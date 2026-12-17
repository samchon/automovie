/** A rectangle along the axes of one frame's floor plan, metres. */
export interface IFurnishBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}
