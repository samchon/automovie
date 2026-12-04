import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a leaf, card or sheet of paper falling from a release frame.
 *
 * @see AutoMovieEnginePhysicalProp.flutter
 */
export function flutter<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieEnginePhysicalProp.IFlutter>,
): AutoMovieMotionProp.IRootResult<Link> {
  const fall: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter(props.motion);
  return fall.success ? bindEntityRootMotion(props.entity, fall.value) : fall;
}
