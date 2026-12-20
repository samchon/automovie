// One half-open XZ rectangle in metres, within one declared space.
// The stable numeric id also breaks priority ties. A cut masks lower layers.
export interface ITerrainLayer {
  readonly id: number;
  readonly layer: number;
  readonly priority: number;
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
  readonly surface: number | null;
}
