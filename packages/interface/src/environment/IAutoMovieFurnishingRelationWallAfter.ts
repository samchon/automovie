import type { AutoMovieFurnishingWall } from "./AutoMovieFurnishingWall";

/** A piece on a wall, measured from an earlier piece on the same wall. */
export interface IAutoMovieFurnishingRelationWallAfter {
  /** Discriminator. */
  readonly kind: "wall";

  /** The wall the piece's back face rests on. */
  readonly wall: AutoMovieFurnishingWall;

  /** Role of the earlier piece on the same wall. */
  readonly after: string;

  /** Not admitted: the piece is measured from `after`. */
  readonly offset?: never;

  /**
   * Distance in metres between the box of `after` and this piece's box along
   * the run.
   *
   * @minimum 0
   */
  readonly gap: number;

  /**
   * Height in metres of the piece's box underside above the floor. Absent, a
   * model whose rest box starts above the floor keeps that height, as a wall
   * mirror or board keeps the mounting height its producer cites, and any other
   * stands on the floor.
   */
  readonly elevation?: number;
}
