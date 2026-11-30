import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The body's joint ranges, the one source every fit and every check reads, and
 * their narrowing over a window.
 *
 * A spherical joint is bounded by a swing region and a twist interval
 * (Dobrowolski 2015; Baerlocher and Boulic 2001), a hinge by one interval, and
 * any axis may be locked. The ranges are the engine's humanoid range of motion
 * for this body: a bone's own constraint on the rig where it has one, else the
 * engine's default humanoid table (`AutoMovieEngineDefaultHumanoidRom`), the
 * same pair the posture's projection clamps by.
 */
export namespace AutoMovieMotionHumanLimits {
  /**
   * The body's joint ranges.
   *
   * Each constrained bone of the rig is listed once, by its first occurrence,
   * with its three clinical axes. An axis the joint does not have (a hinge's
   * abduction and twist) is locked at 0. A ball joint gated by swing and twist
   * reports its twist as the swing-twist interval measured from the rig's rest
   * pose, and its flexion and abduction as the intervals that bound its swing,
   * so the box of the three is the region's bounding box: the swing region
   * itself is narrower where the joint's combined cap (`swingDeg`) applies. A
   * bone with no constraint is free and absent.
   *
   * @param context The occurrence's context.
   * @returns The ranges, degrees.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanLimits {
    const joints: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>
    > = {};
    for (const bone of context.body.skeleton.bones) {
      if (joints[bone.bone] !== undefined) continue;
      const constraint: IAutoMovieJointConstraint | null = constraintOf(bone);
      if (constraint === null) continue;
      joints[bone.bone] = {
        flexion: range(constraint.flexion),
        abduction: range(constraint.abduction),
        twist: range(
          constraint.swingTwist === undefined || constraint.swingTwist === null
            ? constraint.twist
            : constraint.swingTwist.twist,
        ),
      };
    }
    return { joints };
  }

  /**
   * Joint ranges narrowed over a window (a cast, a tight sleeve, an injury):
   * every fit in the act measures against the narrowed ranges. Ranges only
   * shrink.
   *
   * Refuses with `parameter` (axis `joints.<bone>`) for a range that widens
   * the body's own.
   *
   * @param context The occurrence's context.
   * @param props The phases, the narrowed ranges and the window.
   * @returns The part.
   */
  export function narrow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLimits.INarrow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanLimits.narrow", "L39", [context, props]);
  }
}

/*
 * A bone's constraint: the rig's own, else the default humanoid table's, else
 * none.
 */
function constraintOf(bone: IAutoMovieBone): IAutoMovieJointConstraint | null {
  return bone.constraint ?? AutoMovieEngineDefaultHumanoidRom[bone.bone] ?? null;
}

/*
 * One axis's range: an interval as given, a missing axis locked at 0.
 */
function range(
  interval: IAutoMovieAngleRange | null,
): IAutoMovieMotionHumanLimits.IRange {
  return interval === null
    ? { minimum: 0, maximum: 0 }
    : { minimum: interval.min, maximum: interval.max };
}
