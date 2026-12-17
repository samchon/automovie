/** The growing buffers of one mesh that holds many blades. */
export interface IPlantSheet {
  /** Flat vertex positions, metres. */
  positions: number[];

  /** Flat unit vertex normals on each blade's upper face. */
  normals: number[];

  /** Flat texture coordinates: across the blade, then from 0 at its base to 1 at its tip. */
  uvs: number[];

  /** Flat linear RGB multipliers in `[0, 1]`. */
  colors: number[];

  /** Triangle indices, counterclockwise on the upper face. */
  indices: number[];
}
