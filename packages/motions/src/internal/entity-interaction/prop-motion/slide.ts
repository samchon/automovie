import { AutoMovieEnginePhysicalProp } from "@automovie/engine";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";

/**
 * Stage a released prop sliding along a plane with its orientation held.
 *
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
