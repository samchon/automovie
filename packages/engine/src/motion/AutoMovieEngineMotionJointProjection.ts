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
import { AutoMovieEngineRigAngle } from "../rom/internal/AutoMovieEngineRigAngle";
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
import { projectJointByCoordinateSweep } from "./internal/projectJointByCoordinateSweep";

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
   * compose it again. The actual composer forwards four completed raw scalars
   * into normalization, whose visitor reads the original normalized components
   * directly into the score. Indexed numeric cells retain the raw values; only
   * a selected paired result creates a quaternion record. Query-owned visitors
   * keep every current input on its synchronous call stack. An exclusive
   * projector-owned workspace reuses empty arrays; nested queries receive
   * separate storage and finally clears all candidate references on return or
   * throw. Unknown clamp outputs own copied bone/F/A/T values, so a callback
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
    const axes: readonly AutoMovieClinicalAxis[] = [
      "flexion",
      "abduction",
      "twist",
    ];
    const mobile: AutoMovieClinicalAxis[] = [];
    const immobile: AutoMovieClinicalAxis[] = [];
    const fixed: IAutoMovieJointPose = {
      bone: props.domain.bone,
      flexion: 0,
      abduction: 0,
      twist: 0,
    };
    for (const axis of axes) {
      const range: IAutoMovieAngleRange | null = constraint?.[axis] ?? null;
      if (range === null) {
        immobile.push(axis);
        continue;
      }
      fixed[axis] = range.min;
      if (range.max > range.min) mobile.push(axis);
    }
    const box: boolean =
      constraint !== null &&
      (constraint.swingTwist === undefined || constraint.swingTwist === null) &&
      (constraint.swingDeg === undefined || constraint.swingDeg === null) &&
      !axes.some((axis: AutoMovieClinicalAxis): boolean => {
        const range: IAutoMovieAngleRange | null = constraint[axis] ?? null;
        return range !== null && range.min > range.max;
      }) &&
      mobile.length <= 2;
    const fixedRigAngles: AutoMovieEngineKinematicsJointRotation.IFixedAngles =
      {};
    const ranges: IAutoMovieAngleRange[] = box
      ? mobile.map((axis: AutoMovieClinicalAxis): IAutoMovieAngleRange => {
          const range: IAutoMovieAngleRange = constraint![axis]!;
          const a: number = AutoMovieEngineRigAngle.toRigAngle(
            range.min,
            props.frame?.[axis],
          )!;
          const b: number = AutoMovieEngineRigAngle.toRigAngle(
            range.max,
            props.frame?.[axis],
          )!;
          fixedRigAngles[axis] = [a, b];
          return { min: Math.min(a, b), max: Math.max(a, b) };
        })
      : [];
    const order: readonly AutoMovieClinicalAxis[] =
      props.basis.rotationOrder === "flexion-abduction-twist"
        ? ["flexion", "abduction", "twist"]
        : props.basis.twistPlacement === "distal"
          ? ["abduction", "flexion", "twist"]
          : ["twist", "abduction", "flexion"];

    // The coefficient dots extend fixedRigAngles with each fixed coordinate's
    // rig angle, which the composers below read as they are prepared.
    const coefficientDots: IAutoMoviePrepareJointRotationCoefficientDots.IReader | null =
      box && mobile.length > 0
        ? prepareJointRotationCoefficientDots({
            basis: props.basis,
            frame: props.frame,
            immobile,
            mobile,
            fixed,
            order,
            fixedRigAngles,
          })
        : null;
    const candidateBox: bilinearAngleBoxCandidates.IPrepared | null =
      box && mobile.length > 0
        ? bilinearAngleBoxCandidates.prepare([
            ranges[0]!,
            ranges[1] ?? { min: 0, max: 0 },
          ])
        : null;

    // One composer, one scalar reader and one inverse reader serve every
    // query: each keeps scratch only inside one synchronous call, and none of
    // them calls a clamp, so a reentrant query never meets another's scratch.
    const compose: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasisQueries(
        props.basis,
        props.frame,
        box ? fixedRigAngles : undefined,
      )();
    const composeScalars: AutoMovieEngineKinematicsJointRotation.IRawReader =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasisScalarQueries(
        props.basis,
        props.frame,
        box ? fixedRigAngles : undefined,
      )();
    const readJointRotation: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotationQueries(
        props.basis,
        props.frame,
      )();
    const scoreBox: IJointProjectionScorer | null =
      box && mobile.length > 0
        ? prepareJointProjectionScores(mobile, composeScalars, props.frame)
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

    /*
     * Every target owns its references, candidates and completed compositions.
     */
    function evaluate(
      rotation: IAutoMovieQuaternion,
      requested: boolean,
    ): IJointProjectionEvaluation {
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
      if (!box || coefficientDots === null || candidateBox === null) {
        if (box && mobile.length === 0)
          return pairJointProjection(
            props.basis,
            props.frame,
            reference,
            requested,
          );
        return projectJointByCoordinateSweep({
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
      const first: AutoMovieClinicalAxis = mobile[0]!;
      const second: AutoMovieClinicalAxis | undefined = mobile[1];
      const dots: readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =
        coefficientDots(reference);
      const pairs: number[] | null = candidateBox.fromScalarsFlat(
        dots[0]!(local),
        dots[2]!(local),
        dots[1]!(local),
        dots[3]!(local),
        AutoMovieEngineRigAngle.toRigAngle(
          reference[first],
          props.frame?.[first],
        ) ?? 0,
        second === undefined
          ? 0
          : (AutoMovieEngineRigAngle.toRigAngle(
              reference[second],
              props.frame?.[second],
            ) ?? 0),
      );
      if (pairs === null)
        return projectJointByCoordinateSweep({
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
    }

    /*
     * The paired projection, carrying its independently admitted bound.
     */
    const withQuaternion: IAutoMovieEngineMotionJointProjectionPairReader &
      IChorded = Object.assign(
      (
        rotation: IAutoMovieQuaternion,
      ): IAutoMoviePrepareJointRotationProjection.IProjection =>
        evaluate(
          rotation,
          true,
        ) as IAutoMoviePrepareJointRotationProjection.IProjection,
      { chord },
    );
    return Object.assign(
      (rotation: IAutoMovieQuaternion): IAutoMovieJointPose =>
        evaluate(rotation, false) as IAutoMovieJointPose,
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

  /**
   * Read a squared angular lower bound owned by the exact paired callback.
   * Native box ownership, zero rig twist and cardinal arcs are checked at
   * construction. A foreign, wrapped or unsupported callback has no bound.
   */
  export function wristChord(
    projector: (IAutoMovieEngineMotionJointProjectionPairReader & IChorded) | undefined,
  ): IAutoMovieEngineMotionWristChord | undefined {
    return projector?.chord;
  }

  /** A paired projection carries its wrist chord bound. */
  export interface IChorded {
    /** The cardinal wrist bound, made with the projection; absent when none. */
    readonly chord?: IAutoMovieEngineMotionWristChord | undefined;
  }
}
