/** Place on a face of a surface. */
export interface IMeshPlace {
  readonly face: number;

  /** Barycentric shares of the face's rows. */
  readonly shares: readonly [number, number, number];

  /** Squared distance from the point asked for. */
  readonly distance: number;
}
