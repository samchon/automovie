import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a rolling ball, barrel or wheel over its declared support.
 *
 * The prop origin is at the roll centre. The physical plan supplies any
 * `rolling` and `rest` cues and holds the final pose after its end.
 *
 * @param props The entity and the centre, surface and release inputs.
 * @returns The entity plan or the unchanged support or roll refusal.
 * @see AutoMovieEnginePhysicalProp.roll
 */
export function roll<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.IRoll>,
): AutoMovieMotionProp.IRootResult<Link> {
  const roll: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll(props.motion);
  return roll.success ? bindEntityRootMotion(props.entity, roll.value) : roll;
}
