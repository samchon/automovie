import { AutoMovieEnginePhysicalProp } from "@automovie/engine";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";

/**
 * Stage a coin or disc precessing on its rim.
 *
 * @see AutoMovieEnginePhysicalProp.spinDown
 */
export function spinDown<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.ISpinDown>,
): AutoMovieMotionProp.IRootResult<Link> {
  const spin: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown(props.motion);
  return spin.success ? bindEntityRootMotion(props.entity, spin.value) : spin;
}
