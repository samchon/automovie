/** One rest-space projection shared by the colour and normal bakes. */
export interface IHumanSkinPattern {
  /** Triangles of exposed skin on the named side, facing the projector. */
  includes(triangle: number): boolean;

  /** Filtered coverage for ink, or unit peak height for relief. */
  sample(
    triangle: number,
    weights: readonly [number, number, number],
    relief: boolean,
  ): number;
}

export namespace IHumanSkinPattern {
  /** Mesh before chart splitting. Positions in metres, filter radii in millimetres. */
  export interface ISurface {
    readonly positions: ArrayLike<number>;
    readonly normals: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly owners: readonly string[];
    readonly coordinates: ArrayLike<number>;
    readonly closed: Uint8Array;
    readonly filterRadiusMm: ArrayLike<number>;
  }
}
