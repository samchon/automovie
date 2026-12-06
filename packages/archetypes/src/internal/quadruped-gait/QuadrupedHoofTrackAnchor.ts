import type { IQuadrupedHoofTrackStraightAnchor } from "./IQuadrupedHoofTrackStraightAnchor";
import type { IQuadrupedHoofTrackUncoveredAnchor } from "./IQuadrupedHoofTrackUncoveredAnchor";
import type { IQuadrupedHoofTrackWorldAnchor } from "./IQuadrupedHoofTrackWorldAnchor";

/** Stored hoof geometry for straight, world-anchored or uncovered footing. */
export type QuadrupedHoofTrackAnchor =
  | IQuadrupedHoofTrackStraightAnchor
  | IQuadrupedHoofTrackWorldAnchor
  | IQuadrupedHoofTrackUncoveredAnchor;
