import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IHumanColliderPlacementPlaced,
} from "../collider-placement/IHumanColliderPlacementPlaced";
import {
  prepareHumanColliderPlacement,
} from "../collider-placement/prepareHumanColliderPlacement";
import type {
  ISelectiveSetDownGripMeasure,
} from "./ISelectiveSetDownGripMeasure";
import { prepareMeasured } from "./selective-set-down-grip/prepareMeasured";

/**
 * The grip's contacts as a hand's posed colliders show them.
 *
 * - `selected`: the thumb and index pads each on one of the box's two
 *   opposed grip faces, within the contact tolerance and on the face itself.
 * - `retained`: the item stored in the hand by its ulnar digits (Exner 1992,
 *   "In-hand manipulation skills", in Case-Smith and Pehoski, Development of
 *   Hand Skills in the Child, AOTA: the ulnar digits keep an object stored
 *   in the hand while the radial digits work another). The palm touches the
 *   box and the ring pad lies on its far face, each within the contact
 *   tolerance: two soft contacts on opposed faces, the line between them
 *   along both faces' normals, hold a body in force closure, the patches'
 *   friction resisting the turn about that line (Lynch and Park 2017,
 *   Modern Robotics, section 12.2.3). The little finger is tucked, curled
 *   until it meets what it meets or its range ends, and need not touch:
 *   Exner's ulnar digits are the hand's stability side, not a contact the
 *   hold needs, and what the hand must not do is pass into the item
 *   (`clear`). For either grip the axis is local to the box's shape and
 *   defaults to the positive x axis of the original fitted frame.
 * - `clear`: no part of the hand inside a solid, strictly: the depth of
 *   rounding alone is let through, and a `pressed` part may sink its `by`
 *   deeper (a pad bearing on the support, `HUMAN_GRIP_PAD`).
 */
export function prepareSelectiveSetDownGripMeasure(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => ISelectiveSetDownGripMeasure {
  const measured: (
    parts: readonly IHumanColliderPlacementPlaced[],
  ) => ISelectiveSetDownGripMeasure = prepareMeasured(side);
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (bones: IAutoMovieResolvedBones): ISelectiveSetDownGripMeasure =>
    measured(placement(bones));
}
