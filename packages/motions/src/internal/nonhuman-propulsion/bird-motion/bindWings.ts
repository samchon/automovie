import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionWing,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
} from "@automovie/interface";
import { prepareBirdWingJoints } from "../prepareBirdWingJoints";
import type { AutoMovieMotionBird } from "../../../entity/AutoMovieMotionBird";

/**
 * Bind the wings to a prepared course and publish an entity pose plan.
 *
 * Link binding follows three.js PropertyBinding
 * (`55ac1a2b1c21705e768cac2d0542f48d7e69bd32`,
 * `src/animation/PropertyBinding.js:277`). The three.js bird example keeps
 * the wing animation and the body path separate
 * (`examples/webgl_gpgpu_birds_gltf.html:235` at the same revision).
 *
 * The course owns root placement, rates and named instants. The wing's time
 * starts at the course's first second. Reads outside the course hold the
 * nearer end's wing pose. A continuous `flap` publishes a `wingbeat` clock.
 * Intermittent strokes follow the wing kernel's pauses. The `glide` and
 * `soar` modes keep the wings spread through the course.
 *
 * @param props The entity, wing law and rig links.
 * @param course The prepared course on the film clock.
 * @returns The entity plan, a wing-kernel refusal, or a `wing-joint` refusal
 *   for an inadmissible rig, a missing or shared hinge, a coupled or
 *   interlocked wing binding, or a fold that lacks tucked travel or hangs
 *   from the wrong shoulder. The full stroke must fit every binding's range.
 */
export function bindWings<Link extends string>(
  props: AutoMovieMotionBird.IBindWings<Link>,
  course: AutoMovieEngineMotionFlight.IPlan,
): AutoMovieMotionBird.IBindingResult<Link> {
  const { entity, wings }: AutoMovieMotionBird.IBindWings<Link> = props;
  const wing: ReturnType<typeof AutoMovieEngineMotionWing.prepare> =
    AutoMovieEngineMotionWing.prepare(wings);
  if (!wing.success) return wing;
  const joints: ReturnType<typeof prepareBirdWingJoints<Link>> =
    prepareBirdWingJoints(entity, wings);
  if (!joints.success) return joints;
  const { start, end }: AutoMovieEngineMotionFlight.IPlan = course;
  const travels: (t: number) => IAutoMovieMotionPose<Link>["travels"] =
    wing.value.frequency === 0
      ? (): IAutoMovieMotionPose<Link>["travels"] => ({})
      : (t: number): IAutoMovieMotionPose<Link>["travels"] =>
          joints.value(
            wing.value.at(Math.max(start, Math.min(t, end)) - start),
          );
  const cycles: IAutoMovieMotionCycle[] =
    wings.mode === "flap"
      ? [
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: "wingbeat",
            start,
            end,
            frequency: wing.value.frequency,
          }),
        ]
      : [];
  return {
    success: true,
    value: {
      entity,
      start,
      end,
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root: course.at(t).transform,
        links: {},
        travels: travels(t),
      }),
      rate: course.at,
      cycles,
      instants: course.instants.map(
        ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
          name: label,
          time,
        }),
      ),
    },
  };
}
