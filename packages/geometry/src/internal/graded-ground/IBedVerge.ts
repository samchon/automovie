import type { IGroundSlope } from "./IGroundSlope";

/** The slope that runs away from one bed, up where it is cut or down where filled. */
export interface IBedVerge {
  /** Climb or fall for each metre away from the bed. */
  readonly rate: number;

  /**
   * Read the verge at a point. On the bed it has the bed's height.
   *
   * @param outer Reads a point on the bed's border as one just beyond it.
   */
  readonly at: (x: number, z: number, outer?: boolean) => IGroundSlope;

  /**
   * Read the verge at a point using precomputed signed edge offsets from one shared bed pass.
   */
  readonly atWithOffsets?: (
    x: number,
    z: number,
    offsets: readonly number[],
    farthest: number,
    farthestIndex: number,
    outer?: boolean,
  ) => IGroundSlope;

  /**
   * The edge whose plane the verge is at every corner of a triangle and so in all
   * of it, apart from the bed itself; `null` when the triangle meets a bend.
   */
  readonly plane: (corners: readonly number[]) => IGroundSlope | null;
}
