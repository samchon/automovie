/**
 * Internal symbol attaching immutable baked carry poses computed during
 * settlement (`settleHumanSegments`) onto a segment's prepared `anchors`
 * function for O(1) playback in `prepareLeaf`.
 */
export const CARRIED_BAKED: unique symbol = Symbol("automovie.carriedBaked");
