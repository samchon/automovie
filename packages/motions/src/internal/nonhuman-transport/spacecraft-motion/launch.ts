import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a launch and gravity turn from a level pad.
 *
 * The rig starts at the pad, with local +Y along thrust. Ignition, pitch,
 * burnouts and separations retain their film seconds. The exact cutoff
 * retains its outgoing rate for the next shot. Rig joints stay at rest.
 *
 * @param props The craft and authored ascent.
 * @returns The entity plan or the ascent kernel's refusal.
 * @see AutoMovieEngineMotionOrbit.ascend
 */
export function launch<Link extends string>(
  props: AutoMovieMotionSpacecraft.ILaunch<Link>,
): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.ascend> =
    AutoMovieEngineMotionOrbit.ascend(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
