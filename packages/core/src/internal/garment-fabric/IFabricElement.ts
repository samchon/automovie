/** Shape gradients of corners one and two in the orthonormal yarn frame. */
export interface IFabricElement {
  readonly vertices: readonly [number, number, number];
  readonly area: number;
  readonly warp: readonly [number, number];
  readonly weft: readonly [number, number];
}
