import type { AutoMovieFurnishingWall } from "./AutoMovieFurnishingWall";

/**
 * The piece's back box face on the inner face of a wall, its front facing
 * into the room.
 *
 * The piece runs along the wall from left to right for a person standing in
 * the room and facing the wall: `-z` runs -X to +X at heading 0, `+z` runs +X
 * to -X at heading 180, `+x` runs -Z to +Z at heading -90 and `-x` runs +Z to
 * -Z at heading 90. The run direction is always the piece's local +X.
 */
export interface IAutoMovieFurnishingRelationWall {
  /** Discriminator. */
  readonly kind: "wall";

  /** The wall the piece's back face rests on. */
  readonly wall: AutoMovieFurnishingWall;

  /**
   * Role of an earlier piece on the same wall. The piece's box then starts
   * `gap` metres past that piece's box along the run, and `offset` is
   * refused.
   */
  readonly after?: string;

  /**
   * Distance in metres from the run's start corner to the piece's box, used
   * without `after`. The default is zero.
   */
  readonly offset?: number;

  /**
   * Distance in metres between the box of `after` and this piece's box along
   * the run, used only with `after`. The default is zero.
   */
  readonly gap?: number;

  /**
   * Height in metres of the piece's box underside above the floor. The
   * default is the model's own rest-box underside height when positive and
   * zero otherwise, so a floor piece stands on the floor and a wall mirror or
   * board keeps the mounting height its producer cites.
   */
  readonly elevation?: number;
}
