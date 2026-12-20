// Closed axis-aligned quad at height y, in tile coordinates. Adjacent
// faces share a positive-length edge interval. Indices refer to the same
// mesh. A region is a connected component within one declared space.
export interface INavigationFace {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  maxZ: number;
  readonly y: number;
  readonly neighbours: number[];
  region: number;
}
