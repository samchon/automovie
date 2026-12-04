import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a powered descent to an authored landing pad.
 *
 * The rig's origin reaches the pad at `touchdown`, with local +Y along
 * thrust. The plan publishes `ignition` and `touchdown` on the film clock
 * and holds the endpoint pose after touchdown. Rig joints remain at rest.
 *
 * @param props The craft, descent and landing pad.
 * @returns The entity plan or the kernel's time, clearance or burn refusal.
 * @see AutoMovieEngineMotionOrbit.land
 */
export function land<Link extends string>(props: AutoMovieMotionSpacecraft.ILanding<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
