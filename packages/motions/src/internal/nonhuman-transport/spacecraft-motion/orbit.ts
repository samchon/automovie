import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a craft coasting in a central-body orbit.
 *
 * Place the central body at the world origin. Model the craft with +Z
 * forward and +Y normal to the orbital plane. Reads before the epoch hold
 * the first frame. Use `periapsis1` and `apoapsis1`, where present, to cue
 * the shot from the same clock as the visible craft.
 *
 * @param props The craft and the authored orbit.
 * @returns The entity plan or the orbit kernel's refusal.
 * @see AutoMovieEngineMotionOrbit.prepare
 */
export function orbit<Link extends string>(props: AutoMovieMotionSpacecraft.IOrbit<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.prepare> =
    AutoMovieEngineMotionOrbit.prepare(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
