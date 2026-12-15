import { AutoMovieCorePhysicalProp } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { bindPropResult } from "./bindPropResult";

/**
 * Stage a coin or disc precessing on its rim.
 *
 * @see AutoMovieCorePhysicalProp.spinDown
 */
export function spinDown<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieCorePhysicalProp.ISpinDown>,
): AutoMovieMotionProp.IRootResult<Link> {
  const spin: ReturnType<typeof AutoMovieCorePhysicalProp.spinDown> =
    AutoMovieCorePhysicalProp.spinDown(props.motion);
  const { entity, motion } = props;
  return bindPropResult(entity, "spinDown", spin, motion.start, {
    filmTime: motion.start,
    point: motion.point,
  });
}
