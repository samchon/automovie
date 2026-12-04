import type {
  AutoMovieClinicalAxis,
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMoviePrepareJointRotationCoefficientDots,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { type IPreparedBilinearAngleBoxCandidates, prepareBilinearAngleBoxCandidates } from "../internal/rotation/bilinearAngleBoxCandidates";
import type { IAutoMovieEngineMotionJointProjectionPairReader } from "./IAutoMovieEngineMotionJointProjectionPairReader";
import type { IAutoMovieEngineMotionWristChord } from "./IAutoMovieEngineMotionWristChord";
import type { IJointProjectionClamp } from "../internal/joint-projection/IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "../internal/joint-projection/IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "../internal/joint-projection/IJointProjectionScorer";
import { prepareCardinalWristChord } from "../internal/distal-twist/prepareCardinalWristChord";
import { prepareClampKeepsJointReading } from "./internal/prepareClampKeepsJointReading";
import { prepareJointProjectionClamp } from "../internal/joint-projection/prepareJointProjectionClamp";
import { prepareJointProjectionScores } from "./internal/prepareJointProjectionScores";
import { prepareJointRotationCoefficientDots } from "./internal/prepareJointRotationCoefficientDots";
import { preparePairJointProjection } from "../internal/joint-projection/preparePairJointProjection";
import { prepareSolveJointByCoordinateSweep } from "./internal/prepareSolveJointByCoordinateSweep";

/** Same-query access to the selected joint's already completed composition. */
export namespace AutoMovieEngineMotionJointProjection {
  /** Inputs used to prepare a joint rotation projection. */
  export interface IProps {
    /** The admitted clinical rotation domain. */
    domain: IAutoMovieJointRotationDomain;

    /** The joint's orthonormal clinical basis. */
    basis: IAutoMovieJointAxes;

    /** The authored joint rest frame, when available. */
    frame?: IAutoMovieRestFrame | undefined;

    /** The exact clamp used to admit a candidate joint pose. */
    clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  }

  /**
   * Prepare projection into a joint's clinical rotation domain.
   *
   * Pass bone-local rotations with parent and rest transforms removed.
   * The clamped inverse reading wins numerical ties where it remains optimal.
   * The objective uses the absolute quaternion dot, which orders rotations
   * by angle as in [Godot Quaternion::angle_to](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/core/math/quaternion.cpp#L36).
   * A box with at most two mobile axes uses finite quaternion product
   * candidates. Coupled limits and other domains use a bounded
   * coordinate search, which can find a local optimum.
   *
   * The result's withQuaternion reader returns the same selected joint and
   * its raw composition. A foreign clamp keeps its props receiver and each
   * returned joint is copied before another candidate is tested.
   *
   * Swivel proposals for native two-axis boxes require actual ROM and FK
   * admission by the caller. A paired native wrist projector may also
   * expose a chord bound.
   */
  export function prepare(
    props: IProps,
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
        toRig: AutoMovieEngineKinematics.prepareToRigAngle(
          props.frame?.flexion,
        ),
      },
      {
        axis: "abduction",
        range: constraint?.abduction ?? null,
        read: (joint: IAutoMovieJointPose): number | null => joint.abduction,
        toRig: AutoMovieEngineKinematics.prepareToRigAngle(
          props.frame?.abduction,
        ),
      },
      {
        axis: "twist",
        range: constraint?.twist ?? null,
        read: (joint: IAutoMovieJointPose): number | null => joint.twist,
        toRig: AutoMovieEngineKinematics.prepareToRigAngle(props.frame?.twist),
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
          range === null || !(range.min > range.max),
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
    const compose: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        props.basis,
        props.frame,
      );
    const readJointRotation: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        props.basis,
        props.frame,
      );
    const scoreBox: IJointProjectionScorer | null =
      box && mobile.length > 0
        ? prepareJointProjectionScores(mobile, compose, props.frame)
        : null;
    const chord: IAutoMovieEngineMotionWristChord | undefined =
      box &&
      constraint !== null &&
      constraint.twist === null &&
      mobile.length === 2 &&
      mobile[0] === "flexion" &&
      mobile[1] === "abduction" &&
      (props.frame?.twist?.neutral ?? 0) === 0 &&
      AutoMovieEngineKinematics.clampJointToSkeletonOwnsConstraint(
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

    /*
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

    /*
     * The paired projection, carrying its independently admitted bound.
     */
    const withQuaternion: IAutoMovieEngineMotionJointProjectionPairReader &
      IChorded = Object.assign(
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
            AutoMovieEngineKinematics.borrowClampJoint(props.clamp) ===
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

  /** A paired projection carries its wrist chord bound. */
  export interface IChorded {
    /**
     * The squared angular lower bound owned by the exact paired callback: native
     * box ownership, zero rig twist and cardinal arcs are checked when it is
     * made with the projection. A foreign, wrapped or unsupported callback has
     * none.
     */
    readonly chord?: IAutoMovieEngineMotionWristChord | undefined;
  }

  /* One clinical coordinate of the projected joint. */
  interface ICoordinate {
    axis: AutoMovieClinicalAxis;
    range: IAutoMovieAngleRange | null;
    read: (joint: IAutoMovieJointPose) => number | null;
    toRig: (clinical: number | null) => number | null;
  }
}
