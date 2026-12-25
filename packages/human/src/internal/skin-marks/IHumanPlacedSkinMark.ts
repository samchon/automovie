/** One mark that stands where it was put. */
export interface IHumanPlacedSkinMark {
  /** Triangle that holds its middle, index offset divided by three. */
  readonly triangle: number;

  /** Barycentric weights of the middle, in the mesh's corner order. */
  readonly weights: readonly [number, number, number];

  /** Diameter on the rest surface, millimetres. */
  readonly diameterMm: number;
}
