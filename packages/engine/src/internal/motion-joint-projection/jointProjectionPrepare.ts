import type { IAutoMoviePrepareJointRotationProjection, IAutoMovieJointRotationDomain, IAutoMovieJointPose, AutoMovieClinicalAxis, IAutoMovieAngleRange, IAutoMoviePrepareJointRotationCoefficientDots, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import { prepareToRigAngle } from "../joint-rom/prepareToRigAngle";
import { clampJointToSkeletonOwnsConstraint } from "../joint-rom/clampJointToSkeletonOwnsConstraint";
import { borrowClampJoint } from "../joint-rom/borrowClampJoint";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { type IPreparedBilinearAngleBoxCandidates, prepareBilinearAngleBoxCandidates } from "../rotation/bilinearAngleBoxCandidates/index";
import type { IAutoMovieEngineMotionJointProjectionPairReader } from "../../motion/IAutoMovieEngineMotionJointProjectionPairReader";
import type { IAutoMovieEngineMotionWristChord } from "../../motion/IAutoMovieEngineMotionWristChord";
import type { IJointProjectionClamp } from "../joint-projection/IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "../joint-projection/IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "../joint-projection/IJointProjectionScorer";
import { prepareCardinalWristChord } from "../distal-twist/prepareCardinalWristChord";
import { prepareClampKeepsJointReading } from "../joint-projection/prepareClampKeepsJointReading";
import { prepareJointProjectionClamp } from "../joint-projection/prepareJointProjectionClamp";
import { prepareJointProjectionScores } from "../joint-projection/prepareJointProjectionScores";
import { prepareJointRotationCoefficientDots } from "../joint-projection/prepareJointRotationCoefficientDots";
import { preparePairJointProjection } from "../joint-projection/preparePairJointProjection";
import { prepareSolveJointByCoordinateSweep } from "../joint-projection/prepareSolveJointByCoordinateSweep";
import { prepareAdmitPreparedJointInto } from "../kinematics/forward-kinematics/prepareAdmitPreparedJointInto";

import type { AutoMovieEngineMotionJointProjection } from "../../motion/AutoMovieEngineMotionJointProjection";
import type { ICoordinate } from "./ICoordinate";

/**
 * Prepare projection into a joint's clinical rotation domain.
 */
export function jointProjectionPrepare(
  props: AutoMovieEngineMotionJointProjection.IProps,
): IAutoMoviePrepareJointRotationProjection.IProjector {
  const constraint: IAutoMovieJointRotationDomain["constraint"] =
    props.domain.constraint;
  // The joint's three coordinates, each with its range, its reading in a pose
  // and its rig angle.
  const coordinates: readonly ICoordinate[] = [
    {
      axis: "flexion",
      range: constraint?.flexion ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.flexion,
      toRig: prepareToRigAngle(
        props.frame?.flexion,
      ),
    },
    {
      axis: "abduction",
      range: constraint?.abduction ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.abduction,
      toRig: prepareToRigAngle(
        props.frame?.abduction,
      ),
    },
    {
      axis: "twist",
      range: constraint?.twist ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.twist,
      toRig: prepareToRigAngle(props.frame?.twist),
    },
  ];
  const immobile: AutoMovieClinicalAxis[] = coordinates
    .filter((each: ICoordinate): boolean => each.range === null)
    .map((each: ICoordinate): AutoMovieClinicalAxis => each.axis);
  const fixed: IAutoMovieJointPose = {
    bone: props.domain.bone,
    flexion: constraint?.flexion?.min ?? 0,
    abduction: constraint?.abduction?.min ?? 0,
    twist: constraint?.twist?.min ?? 0,
  };
  const moving: ICoordinate[] = coordinates.filter(
    ({ range }: ICoordinate): boolean =>
      range !== null && range.max > range.min,
  );
  const mobile: AutoMovieClinicalAxis[] = moving.map(
    (each: ICoordinate): AutoMovieClinicalAxis => each.axis,
  );
  const box: boolean =
    constraint !== null &&
    (constraint.swingTwist === undefined || constraint.swingTwist === null) &&
    (constraint.swingDeg === undefined || constraint.swingDeg === null) &&
    coordinates.every(
      ({ range }: ICoordinate): boolean =>
        range === null || range.min <= range.max,
    ) &&
    mobile.length <= 2;
  const ranges: IAutoMovieAngleRange[] = box
    ? moving.map(({ range, toRig }: ICoordinate): IAutoMovieAngleRange => {
        const a: number = toRig(range!.min)!;
        const b: number = toRig(range!.max)!;
        return { min: Math.min(a, b), max: Math.max(a, b) };
      })
    : [];
  const order: readonly AutoMovieClinicalAxis[] =
    props.basis.rotationOrder === "flexion-abduction-twist"
      ? ["flexion", "abduction", "twist"]
      : props.basis.twistPlacement === "distal"
        ? ["abduction", "flexion", "twist"]
        : ["twist", "abduction", "flexion"];

  const coefficientDots: IAutoMoviePrepareJointRotationCoefficientDots.IReader | null =
    box && mobile.length > 0
      ? prepareJointRotationCoefficientDots({
          basis: props.basis,
          frame: props.frame,
          immobile,
          mobile,
          fixed,
          order,
        })
      : null;
  const candidateBox: IPreparedBilinearAngleBoxCandidates | null =
    box && mobile.length > 0
      ? prepareBilinearAngleBoxCandidates([
          ranges[0]!,
          ranges[1] ?? { min: 0, max: 0 },
        ])
      : null;

  // One composer and one inverse reader serve every query.
  const composeInto: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void = prepareAdmitPreparedJointInto({
    axes: props.basis,
    basis: props.basis,
    frame: props.frame,
  });
  const composeScratch: Float64Array = new Float64Array(4);
  const compose: AutoMovieEngineKinematicsJointRotation.IComposer = (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ): IAutoMovieQuaternion => {
    composeInto(
      composeScratch,
      0,
      joint.flexion,
      joint.abduction,
      joint.twist,
    );
    return {
      x: composeScratch[0]!,
      y: composeScratch[1]!,
      z: composeScratch[2]!,
      w: composeScratch[3]!,
    };
  };
  const readJointRotation: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      props.basis,
      props.frame,
    );
  const scoreBox: IJointProjectionScorer | null =
    box && mobile.length > 0
      ? prepareJointProjectionScores(mobile, compose, props.frame, composeInto)
      : null;
  const chord: IAutoMovieEngineMotionWristChord | undefined =
    box &&
    constraint !== null &&
    constraint.twist === null &&
    mobile.length === 2 &&
    mobile[0] === "flexion" &&
    mobile[1] === "abduction" &&
    (props.frame?.twist?.neutral ?? 0) === 0 &&
    clampJointToSkeletonOwnsConstraint(
      props.clamp,
      constraint,
    )
      ? prepareCardinalWristChord(props.basis, ranges[0]!, ranges[1]!)
      : undefined;

  const first: ICoordinate | undefined = moving[0];
  const second: ICoordinate | undefined = moving[1];
  const readClamp: (raw: IAutoMovieJointPose) => IJointProjectionClamp =
    prepareJointProjectionClamp(props);
  const pair: (
    joint: IAutoMovieJointPose,
    requested: boolean,
    quaternion?: IAutoMovieQuaternion,
  ) => IJointProjectionEvaluation = preparePairJointProjection(compose);
  const keeps: (
    shown: IAutoMovieJointPose,
    raw: IAutoMovieJointPose,
  ) => boolean = prepareClampKeepsJointReading(props.frame);
  const sweep: ReturnType<typeof prepareSolveJointByCoordinateSweep> | null =
    box && first === undefined
      ? null
      : prepareSolveJointByCoordinateSweep({ frame: props.frame, compose });

  /**
   * Every target owns its references, candidates and completed compositions.
   */
  function prepareEvaluate(
    requested: boolean,
  ): (rotation: IAutoMovieQuaternion) => IJointProjectionEvaluation {
    return (rotation: IAutoMovieQuaternion): IJointProjectionEvaluation => {
      const local: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.normalize(rotation);
      const raw: IAutoMovieJointPose = {
        bone: fixed.bone,
        ...readJointRotation(local),
      };
      const clamp: IJointProjectionClamp = readClamp(raw);
      const reference: IAutoMovieJointPose = clamp.reference;
      if (
        first === undefined ||
        coefficientDots === null ||
        candidateBox === null
      ) {
        return sweep === null
          ? pair(reference, requested)
          : sweep({ local, raw, clamp, requested });
      }

      // A reading its clamp leaves as it is lies inside the box already: it
      // composes the asked rotation itself, no admitted articulation is
      // nearer than none away, and it is the reference every tie keeps.
      if (keeps(reference, raw)) return pair(reference, requested);
      const dots: readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =
        coefficientDots(reference);
      const pairs: number[] | null = candidateBox.fromScalarsFlat(
        dots[0]!(local),
        dots[2]!(local),
        dots[1]!(local),
        dots[3]!(local),
        first.toRig(first.read(reference)) ?? 0,
        second === undefined
          ? 0
          : (second.toRig(second.read(reference)) ?? 0),
      );
      if (pairs === null) return sweep!({ local, raw, clamp, requested });
      return scoreBox!(local, reference, pairs, clamp, requested);
    };
  }

  /**
   * The paired projection, carrying its independently admitted bound.
   */
  const withQuaternion: IAutoMovieEngineMotionJointProjectionPairReader &
    AutoMovieEngineMotionJointProjection.IChorded = Object.assign(
    prepareEvaluate(true) as (
      rotation: IAutoMovieQuaternion,
    ) => IAutoMoviePrepareJointRotationProjection.IProjection,
    { chord },
  );
  const swivelCandidates: NonNullable<
    IAutoMoviePrepareJointRotationProjection.IProjector["swivelCandidates"]
  > =
    box && mobile.length === 2
      ? (
          cosine: IAutoMovieQuaternion,
          sine: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationProjection.ISwivelCandidates =>
          borrowClampJoint(props.clamp) ===
          undefined
            ? null
            : coefficientDots!.swivels(fixed, cosine, sine)
      : (): null => null;
  return Object.assign(
    prepareEvaluate(false) as (
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieJointPose,
    { withQuaternion, swivelCandidates },
  );
}
