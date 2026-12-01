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
import { bilinearAngleBoxCandidates } from "../math/internal/bilinearAngleBoxCandidates";
import type { IAutoMovieEngineMotionJointProjectionPairReader } from "./IAutoMovieEngineMotionJointProjectionPairReader";
import type { IAutoMovieEngineMotionWristChord } from "./IAutoMovieEngineMotionWristChord";
import type { IJointProjectionClamp } from "./internal/IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./internal/IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "./internal/IJointProjectionScorer";
import { clampKeepsJointReading } from "./internal/clampKeepsJointReading";
import { pairJointProjection } from "./internal/pairJointProjection";
import { prepareCardinalWristChord } from "./internal/prepareCardinalWristChord";
import { prepareJointProjectionClamp } from "./internal/prepareJointProjectionClamp";
import { prepareJointProjectionScores } from "./internal/prepareJointProjectionScores";
import { prepareJointRotationCoefficientDots } from "./internal/prepareJointRotationCoefficientDots";
import { solveJointByCoordinateSweep } from "./internal/solveJointByCoordinateSweep";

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
   * Prepare the nearest effector articulation under one unchanged clinical rig.
   * The admitted normalized basis, rest frame, domain and clamp must describe
   * the same joint and remain unchanged until the owning fit releases this
   * closure. Targets are bone-local articulations after parent and fixed rest
   * frames have been removed. The initial reference is the existing Euler
   * reading clamped through the caller's actual clamp, so numerical ties keep
   * that reading.
   *
   * A plain box with at most two positive-width coordinates has a bilinear
   * quaternion objective. Actual Euler factor order and fixed-axis quaternions
   * give four coefficients per actual fixed null/numeric mode; a finite
   * SVD/boundary candidate list then contains its mathematical maximum. Every
   * candidate is converted back to clinical degrees and clamped before its
   * actual composed dot is compared. Within one query, exactly equal admitted
   * clinical records share that composition and score. Their first occurrence
   * also wins every later tie, so duplicate occurrences need no retained score
   * or distance record. Full-turn aliases, neutral/sign maps and a fixed middle
   * coordinate remain in that path. withQuaternion additionally returns the
   * selected joint's already completed raw composition for a caller that will
   * compose it again. Each query scores its candidates on storage of its own;
   * indexed numeric cells retain the raw values, and only a selected paired
   * result creates a quaternion record. Unknown clamp outputs own copied bone/F/A/T values, so a callback
   * reusing one mutable result cannot overwrite a retained reference or
   * selected joint. Explicit swivelCandidates proposes intersections of an
   * algebraic quaternion half-angle circle with a native two-axis product
   * surface. Its deferred native-clamp gate leaves ordinary callable
   * observations unchanged; actual angle ranges, clamping, FK and goals still
   * belong to its curve consumer.
   *
   * Coupled swing/swing-twist gates, three mobile axes and unrepresentable
   * alias arithmetic are refined one clinical coordinate at a time, at most
   * four sweeps and none after a sweep that moves nothing. Along one coordinate
   * the composed rotation's signed dot with the target is a sinusoid of half
   * that coordinate's rig angle, so where the clamp returns the line's
   * candidates as asked (a box's own coordinates) the line's least error is
   * read at the sinusoid's stationary value inside the span or at the span's
   * ends, with no search. Where the clamp moves a candidate off the line (a
   * coupled gate or a foreign callback), nothing states what it composes there,
   * and that line keeps its forty-step bracketed search. That fallback is a
   * bounded local search, not a global-optimum guarantee. The analytic
   * comparison identifies dots only within their summation error; it does not
   * declare an unreachable rotation reached or change a ROM limit.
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
    const candidateBox: bilinearAngleBoxCandidates.IPrepared | null =
      box && mobile.length > 0
        ? bilinearAngleBoxCandidates.prepare([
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
          bone: props.domain.bone,
          ...readJointRotation(local),
        };
        const clamp: IJointProjectionClamp = prepareJointProjectionClamp(
          props,
          raw,
        );
        const reference: IAutoMovieJointPose = clamp.reference;
        if (
          first === undefined ||
          coefficientDots === null ||
          candidateBox === null
        ) {
          if (box && first === undefined)
            return pairJointProjection(
              props.basis,
              props.frame,
              reference,
              requested,
            );
          return solveJointByCoordinateSweep({
            props,
            basis: props.basis,
            frame: props.frame,
            compose,
            local,
            raw,
            reference,
            clamp,
            requested,
          });
        }

        // A reading its clamp leaves as it is lies inside the box already: it
        // composes the asked rotation itself, no admitted articulation is
        // nearer than none away, and it is the reference every tie keeps.
        if (clampKeepsJointReading(props.frame, reference, raw))
          return pairJointProjection(
            props.basis,
            props.frame,
            reference,
            requested,
          );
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
        if (pairs === null)
          return solveJointByCoordinateSweep({
            props,
            basis: props.basis,
            frame: props.frame,
            compose,
            local,
            raw,
            reference,
            clamp,
            requested,
          });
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
    return Object.assign(
      prepareEvaluate(false) as (
        rotation: IAutoMovieQuaternion,
      ) => IAutoMovieJointPose,
      {
        withQuaternion,
        swivelCandidates: (
          cosine: IAutoMovieQuaternion,
          sine: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationProjection.ISwivelCandidates => {
          if (
            !box ||
            mobile.length !== 2 ||
            AutoMovieEngineKinematics.borrowClampJoint(props.clamp) ===
              undefined
          )
            return null;

          // Genuine box clamps emit numeric fixed coordinates from numeric
          // decomposition, so the canonical fixed mode governs this family.
          // These are orientation proposals, never admitted joint results.
          return coefficientDots!.swivels(fixed, cosine, sine);
        },
      },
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
