import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMovieSoftBounds } from "./IAutoMovieSoftBounds";

/**
 * The derived drawable geometry of one soft-body state.
 *
 * The engine owns this derivation. The viewer projection copies the derived
 * positions, normals and UVs into Float32 attributes rather than solving cloth
 * independently; that conversion does not preserve every binary64 value exactly
 * or certify native appearance.
 */
export interface IAutoMovieSoftBodySurface {
  /** Identity of the domain the surface was derived from. */
  domain: string;

  /** Absolute step the surface was derived at. */
  step: number;

  /**
   * Triangulated panel with one vertex per physical particle. A lattice uses
   * two triangles per quad and normalized lattice UVs. Indexed cloth preserves
   * its triangles and material UVs. Normals are area-weighted.
   */
  mesh: IAutoMovieMesh;

  /**
   * World extent of the panel, or `null` when no triangle was emitted at all; a
   * lattice too thin to hold one quad.
   *
   * One nullable box rather than a nullable minimum beside a nullable maximum:
   * the two can only ever be absent together, and a pair that must agree is a
   * pair that can be made to disagree.
   */
  bounds: IAutoMovieSoftBounds | null;
}
