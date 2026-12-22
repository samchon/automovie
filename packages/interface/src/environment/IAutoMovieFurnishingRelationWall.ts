import type { IAutoMovieFurnishingRelationWallAfter } from "./IAutoMovieFurnishingRelationWallAfter";
import type { IAutoMovieFurnishingRelationWallStart } from "./IAutoMovieFurnishingRelationWallStart";

/**
 * The piece's back box face on the inner face of a wall, its front facing
 * into the room, placed from the run's start corner or after an earlier piece.
 *
 * The piece runs along the wall from left to right for a person standing in
 * the room and facing the wall: `-z` runs -X to +X at heading 0, `+z` runs +X
 * to -X at heading 180, `+x` runs -Z to +Z at heading -90 and `-x` runs +Z to
 * -Z at heading 90. The run direction is always the piece's local +X.
 */
export type IAutoMovieFurnishingRelationWall =
  | IAutoMovieFurnishingRelationWallStart
  | IAutoMovieFurnishingRelationWallAfter;
