/** Hair geometry that some body vertices place, before it is bound to a body. */
export interface IHumanAttachment {
  /** Body vertices that place the geometry. */
  readonly vertices: ArrayLike<number>;

  /** Runs of consecutive attachment vertices, in order, that share one root. */
  readonly roots: readonly {
    /** Attachment vertices of the run. */
    readonly count: number;

    /** Body vertices the root lies between, with shares that sum to one. */
    readonly shares: readonly (readonly [vertex: number, share: number])[];
  }[];

  /** Texture coordinates, two per attachment vertex. */
  readonly uvs: ArrayLike<number>;

  /** Triangles, three attachment vertices each. */
  readonly indices: ArrayLike<number>;

  /** Buffers `write` fills, three values per attachment vertex. */
  readonly draw: {
    /** Positions, metres. */
    readonly positions: Float32Array;

    /** Unit normals. */
    readonly normals: Float32Array;
  };

  /** Place the geometry on given body positions. */
  write(positions: ArrayLike<number>): void;
}
