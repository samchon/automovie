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

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";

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
   * Use it to read how far a joint can turn before authoring an angle or a
   * narrowing; to narrow a range over a window, use `narrow`. Skill and seed
   * change nothing. No refusal.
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
   * Joint ranges narrowed over a window (a cast, a tight sleeve, an injury).
   *
   * Use it for a body whose joints cannot reach their usual range for a
   * while; to read the ranges, use `of`.
   *
   * The part carries one joint limit (`IAutoMovieMotionHumanAuthoring.ILimit`)
   * over the window's seconds and writes no channel. `act` gathers it into the
   * plan's `limits`, intersecting it with every other narrowing of the same
   * joint that overlaps it in time. The posture resolver and the arm planner
   * fit within the narrowed ranges while they fit, so a narrowing never breaks
   * a contact by clamping after the fit. Ranges only shrink: each narrowed axis
   * lies within the body's own (`of`), and a bone the body leaves free may be
   * narrowed to any range. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The phases, the narrowed ranges and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, when the window closes
   *   before it opens (axis `to`), or an axis is narrowed to no range or past
   *   the body's own range (axis `joints.<bone>.<axis>`, `feasible` the
   *   body's range in degrees).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function narrow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLimits.INarrow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (to < from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: { kind: "range", minimum: from, maximum: null, unit: "s" },
        reason: `the narrowing closes at ${to.toFixed(3)} s, before it opens at ${from.toFixed(3)} s`,
        fix: "name a closing instant at or after the opening one",
      });
    const own: IAutoMovieMotionHumanLimits["joints"] = of(context).joints;
    for (const [bone, joint] of Object.entries(props.joints) as [
      AutoMovieHumanoidBone,
      IAutoMovieMotionHumanLimits.IJoint,
    ][])
      for (const axis of AXES) {
        const asked: IAutoMovieMotionHumanLimits.IRange = joint[axis];
        const body: IAutoMovieMotionHumanLimits.IRange | undefined =
          own[bone]?.[axis];
        const empty: boolean = asked.minimum > asked.maximum;
        if (
          empty ||
          (body !== undefined &&
            (asked.minimum < body.minimum || asked.maximum > body.maximum))
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `joints.${bone}.${axis}`,
            value: asked,
            feasible: {
              kind: "range",
              minimum: body?.minimum ?? null,
              maximum: body?.maximum ?? null,
              unit: "degrees",
            },
            reason: empty
              ? `${bone}'s ${axis} is narrowed to no range, ${asked.minimum} to ${asked.maximum} degrees`
              : `${bone}'s ${axis} range ${asked.minimum} to ${asked.maximum} degrees widens the body's own ${body!.minimum} to ${body!.maximum}`,
            fix: "narrow the axis to a range inside the body's own, its least angle first",
          });
      }
    return AutoMovieMotionHumanAuthoring.part({
      limits: [{ joints: props.joints, from, to }],
    });
  }
}

/*
 * The clinical axes a joint range has.
 */
const AXES = ["flexion", "abduction", "twist"] as const satisfies readonly (keyof IAutoMovieMotionHumanLimits.IJoint)[];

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
