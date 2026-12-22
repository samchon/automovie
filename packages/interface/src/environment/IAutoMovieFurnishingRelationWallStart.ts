import type { AutoMovieFurnishingWall } from "./AutoMovieFurnishingWall";

/** A piece on a wall, measured from the start corner of the wall's run. */
export interface IAutoMovieFurnishingRelationWallStart {
  /** Discriminator. */
  readonly kind: "wall";

  /** The wall the piece's back face rests on. */
  readonly wall: AutoMovieFurnishingWall;

  /** Not admitted: the piece is measured from the corner. */
  readonly after?: never;

  /**
   * Distance in metres from the run's start corner to the piece's box.
   *
   * @minimum 0
   */
  readonly offset: number;

  /** Not admitted: a gap is measured from an earlier piece. */
  readonly gap?: never;

  /**
   * Height in metres of the piece's box underside above the floor. Absent, a
   * model whose rest box starts above the floor keeps that height, as a wall
   * mirror or board keeps the mounting height its producer cites, and any other
   * stands on the floor.
   */
  readonly elevation?: number;
}
