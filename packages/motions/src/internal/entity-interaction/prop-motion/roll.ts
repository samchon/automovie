import { AutoMovieEnginePhysicalProp } from "@automovie/engine";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";

/**
 * Stage a rolling ball, barrel or wheel over its declared support.
 *
 * @see AutoMovieEnginePhysicalProp.roll
 */
export function roll<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.IRoll>,
): AutoMovieMotionProp.IRootResult<Link> {
  const roll: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll(props.motion);
  return roll.success ? bindEntityRootMotion(props.entity, roll.value) : roll;
}
