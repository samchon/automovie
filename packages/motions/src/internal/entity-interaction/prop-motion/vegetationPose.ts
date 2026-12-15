import type { AutoMovieCoreWind } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { prepareVegetationPose } from "../prepareVegetationPose";

/**
 * Pose a rigid branch link using the prepared bend's tip direction.
 *
 * The hinge has to align with either direction of the world bend axis
 * within the film angular resolution. The root holds its supplied frame.
 * The plan holds the first and last joint values outside the film window.
 * The link shows the tip tangent as a rotation about the branch's fixed
 * base. Use {@link vegetation} for the beam's curved tip displacement.
 *
 * @param props The fixed entity placement, one hinge, material, wind and window.
 * @returns The articulated plan or a refusal for its clock, hinge, branch or wind.
 * @throws {RangeError} If the entity rig or its rigid placement is malformed.
 * @see AutoMovieCoreWind.sway
 * @mechanics delegated
 */
export function vegetationPose<Link extends string>(
  props: AutoMovieMotionProp.IVegetationPose<Link>,
): AutoMovieMotionProp.IRootResult<Link, AutoMovieCoreWind.RefusalKind | "hinge" | "clock"> {
  return prepareVegetationPose<Link>(props, [props]);
}
