import { AutoMovieCorePhysicalProp } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import type { IRootResult } from "./IRootResult";
import { bindPropResult } from "./bindPropResult";

/**
 * Stage a released prop sliding along a plane with its orientation held.
 *
 * @see AutoMovieCorePhysicalProp.slide
 */
export function slide<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieCorePhysicalProp.ISlide>,
): IRootResult<Link> {
  const slide: ReturnType<typeof AutoMovieCorePhysicalProp.slide> =
    AutoMovieCorePhysicalProp.slide(props.motion);
  const { entity, motion } = props;
  return bindPropResult(
    entity,
    "slide",
    slide,
    motion.start,
    {
      filmTime: motion.start,
      point: motion.from.position,
    },
    motion.from,
  );
}
