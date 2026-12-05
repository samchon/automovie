import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";

/*
 * The hull measurements each fixed-seat boat reads while fitting its supports.
 */
/**
 * Measured support frame inputs in the unposed hull's coordinate system.
 */
export interface IBoatConstructionHull {
  /**
   * The resolved base dimensions, including rowboat blade sizes.
   */
  d: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
  /**
   * The bow-to-stern extent.
   */
  length: number;
  /**
   * The widest span across the hull.
   */
  beam: number;
  /**
   * The height of the bottom relative to the waterline.
   */
  bottom: number;
  /**
   * The height of the rail relative to the waterline.
   */
  gunwale: number;
  /**
   * The transom's half-width, zero for a pointed stem.
   */
  stern: number;
}
