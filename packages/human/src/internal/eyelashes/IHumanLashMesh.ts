import type { IHumanLashShafts } from "./IHumanLashShafts";

/**
 * Draw buffers of one side's lashes in one representation.
 *
 * Topology and texture coordinates are fixed; `write` refills positions and
 * normals from posed shafts. `u` runs across a strand and `v` from 0 at the
 * root to 1 at the tip, so an anisotropic tangent turned a quarter from `u`
 * runs along the strand.
 */
export interface IHumanLashMesh {
  /** Tapered tubes, flat ribbons as wide as the shaft, or cards that show several lashes. */
  representation: "card" | "ribbon" | "tube";

  /** Positions, three per vertex, metres. */
  positions: Float32Array;

  /** Unit normals, three per vertex. */
  normals: Float32Array;

  /** Texture coordinates, two per vertex. */
  uvs: Float32Array;

  /** Triangles, three vertices each. */
  indices: Uint32Array;

  /**
   * Refill positions and normals.
   *
   * @param shafts Shafts sampled from the same set.
   */
  write(shafts: IHumanLashShafts): void;
}
