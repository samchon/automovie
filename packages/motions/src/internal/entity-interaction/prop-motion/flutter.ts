import { AutoMovieCorePhysicalProp } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import type { IRootResult } from "./IRootResult";
import { bindPropResult } from "./bindPropResult";

/**
 * Stage a leaf, card or sheet of paper falling from a release frame.
 *
 * @see AutoMovieCorePhysicalProp.flutter
 */
export function flutter<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieCorePhysicalProp.IFlutter>,
): IRootResult<Link> {
  const fall: ReturnType<typeof AutoMovieCorePhysicalProp.flutter> =
    AutoMovieCorePhysicalProp.flutter(props.motion);
  const { entity, motion } = props;
  return bindPropResult(
    entity,
    "flutter",
    fall,
    motion.start,
    {
      filmTime: motion.start,
      point: motion.from.position,
    },
    motion.from,
  );
}
