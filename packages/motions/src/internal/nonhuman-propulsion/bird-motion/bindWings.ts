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

import type { AutoMovieMotionBird } from "../../../entity/AutoMovieMotionBird";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import { prepareBirdWingJoints } from "../prepareBirdWingJoints";

/**
 * Bind the wings to a prepared course.
 *
 * Link binding and separate wing animation follow three.js
 * `55ac1a2b1c21705e768cac2d0542f48d7e69bd32`,
 * `src/animation/PropertyBinding.js:277` and
 * `examples/webgl_gpgpu_birds_gltf.html:235`.
 */
export function bindWings<Link extends string>(
  props: AutoMovieMotionBird.IBindWings<Link>,
  course: AutoMovieEngineMotionFlight.IPlan,
): AutoMovieMotionBird.IBindingResult<Link> {
  const { entity, wings }: AutoMovieMotionBird.IBindWings<Link> = props;
  const wing: ReturnType<typeof AutoMovieEngineMotionWing.prepare> =
    AutoMovieEngineMotionWing.prepare(wings);
  const joints: ReturnType<typeof prepareBirdWingJoints<Link>> =
    prepareBirdWingJoints(entity, wings, wing.success);
  const warnings: AutoMovieMotionBird.IBindingError[] = [
    ...(wing.warnings?.map((error) => ({
      ...error,
      path: "$input.wings" + error.path.slice("$input".length),
    })) ?? []),
    ...(joints.warnings ?? []),
  ];
  const advice = warnings.length === 0 ? {} : { warnings };
  if (!wing.success || !joints.success) {
    const rigRefused = !joints.success &&
      joints.errors.some((error) => error.axis === "entity.rig");
    return {
      success: false,
      value: rigRefused ? null : bindEntityRootMotion(entity, course).value,
      errors: [
        ...(wing.success ? [] : wing.errors.map((error) => ({
          ...error,
          path: "$input.wings" + error.path.slice("$input".length),
        }))),
        ...(joints.success ? [] : joints.errors),
      ],
      ...advice,
    };
  }
  const { start, end }: AutoMovieEngineMotionFlight.IPlan = course;
  if (end === start)
    return { ...bindEntityRootMotion(entity, course), ...advice };
  const stroke = wing.value;
  const write = joints.value;
  if (stroke === null || write === null)
    throw new Error("Successful wing preparation returned no pose reader");
  const travels: (t: number) => IAutoMovieMotionPose<Link>["travels"] =
    stroke.frequency === 0
      ? (): IAutoMovieMotionPose<Link>["travels"] => ({})
      : (t: number): IAutoMovieMotionPose<Link>["travels"] =>
          write(
            stroke.at(Math.max(start, Math.min(t, end)) - start),
          );
  const cycles: IAutoMovieMotionCycle[] =
    wings.mode === "flap"
      ? [
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: "wingbeat",
            start,
            end,
            frequency: stroke.frequency,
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
    ...advice,
  };
}
