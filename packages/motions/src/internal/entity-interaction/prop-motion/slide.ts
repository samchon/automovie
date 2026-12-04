import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a released prop sliding along a plane with its orientation held.
 *
 * The movement publishes `rest` if the prop comes to a permanent stop.
 * The plan keeps that endpoint, including when it falls outside the
 * requested slide window.
 *
 * @param props The entity and the release frame, velocity and surface.
 * @returns The entity plan or the unchanged slide refusal.
 * @see AutoMovieEnginePhysicalProp.slide
 */
export function slide<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.ISlide>,
): AutoMovieMotionProp.IRootResult<Link> {
  const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
    AutoMovieEnginePhysicalProp.slide(props.motion);
  return slide.success
    ? bindEntityRootMotion(props.entity, slide.value)
    : slide;
}
