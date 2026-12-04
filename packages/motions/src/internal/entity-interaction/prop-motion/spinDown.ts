import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a coin or disc precessing on its rim.
 *
 * Place the prop's centre at its rig origin and align its disc axis with
 * local +Y. The physical plan publishes `flat` when the disc settles.
 *
 * @param props The entity and its disc, tilt and support inputs.
 * @returns The entity plan or the unchanged spin-down refusal.
 * @see AutoMovieEnginePhysicalProp.spinDown
 */
export function spinDown<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.ISpinDown>,
): AutoMovieMotionProp.IRootResult<Link> {
  const spin: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown(props.motion);
  return spin.success ? bindEntityRootMotion(props.entity, spin.value) : spin;
}
