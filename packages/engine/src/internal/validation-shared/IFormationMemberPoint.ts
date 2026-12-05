import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Pair a zero-based slot with its designed world-space point.
 *
 * Slot identity lets sparse exceptions/removal carry the same member through
 * runtime placement.
 *
 * This sampled point is not a body envelope or all-member ground certificate.
 *
 * Slot and rest-world-point meanings are documented.
 *
 * Each row has constant scalar/point fields and selected population drives
 * storage.
 *
 * Directional selection shares one row per slot across its16 support
 * directions.
 *
 * Rows belong to the one validation that measured them.
 */
export interface IFormationMemberPoint {
  /**
   * Zero-based slot this point belongs to.
   */
  slot: number;

  /**
   * Designed world-space position of that slot at rest.
   */
  point: IAutoMovieVector3;
}
