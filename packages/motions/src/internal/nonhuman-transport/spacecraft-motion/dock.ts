import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a local docking approach to a station's port.
 *
 * Set the scene axes to the target's co-moving frame, with +Y radial
 * and +Z prograde. The plan publishes `corridor` and `contact` on the
 * film clock and holds its final pose after contact. Stage clearance
 * on the approach before corridor entry.
 *
 * @param props The approaching craft and the authored docking course.
 * @returns The entity plan or the docking kernel's refusal.
 * @see AutoMovieEngineMotionOrbit.dock
 */
export function dock<Link extends string>(props: AutoMovieMotionSpacecraft.IDock<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
