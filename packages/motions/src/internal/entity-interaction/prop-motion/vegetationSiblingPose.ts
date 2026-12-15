import type { AutoMovieCoreWind } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { prepareVegetationPose } from "../prepareVegetationPose";

/**
 * Pose sibling branch hinges in one fixed entity and one shot wind field.
 *
 * Each hinge follows the beam's tip tangent at its own world rest placement.
 * All joint travels share the film clock and hold their boundary values
 * outside it. The link-addressed channels follow Godot 7c97c297,
 * `scene/resources/animation.cpp`, `Animation::track_set_path`.
 *
 * @param props The fixed placement, sibling hinges, wind and film window.
 * @returns The articulated plan or a refusal for its clock, wind, beam,
 *   duplicate link, different parent or inadmissible hinge.
 * @throws {RangeError} If the entity rig or its rigid placement is malformed.
 * @see vegetationPose
 * @mechanics delegated
 */
export function vegetationSiblingPose<Link extends string>(
  props: AutoMovieMotionProp.IVegetationSiblingPose<Link>,
): AutoMovieMotionProp.IRootResult<Link, AutoMovieCoreWind.RefusalKind | "hinge" | "clock" | "duplicate" | "non-sibling"> {
  return prepareVegetationPose<Link>(props, props.branches);
}
