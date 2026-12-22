/** A horizontal cut through one worn outfit, in world metres. */
export interface IAutoMovieGarmentSlice {
  /** Height of the cut. */
  readonly height: number;

  /** The layers cut, in the given order. */
  readonly layers: readonly IAutoMovieGarmentSlice.ILayer[];

  /**
   * Every point where the contours of two layers cross, which is where the two
   * surfaces pass through each other at this height. Empty: they are apart.
   */
  readonly crossings: readonly IAutoMovieGarmentSlice.ICrossing[];
}
export namespace IAutoMovieGarmentSlice {
  /** The surfaces to cut and the height to cut them at. */
  export interface IProps {
    /** World Y in metres. */
    readonly height: number;

    /** Inner first, with the body before its garments. */
    readonly layers: readonly ISurface[];
  }

  /** One surface of the outfit in one pose. */
  export interface ISurface {
    /** The layer's name, distinct within the cut. */
    readonly layer: string;

    /** World XYZ of each vertex in metres. Vertices at one place count as one. */
    readonly positions: ArrayLike<number>;

    /** Vertex triples of the faces. */
    readonly indices: ArrayLike<number>;
  }

  /** One layer's contours at the cut. */
  export interface ILayer {
    readonly layer: string;

    /** The lines that the cut leaves of the layer. Empty: it misses the layer. */
    readonly contours: readonly IContour[];
  }

  /** One contour as ordered points on the cut's plane. */
  export interface IContour {
    /** Whether the last point joins the first, which is not repeated. */
    readonly closed: boolean;

    /** World X and Z of each point, flattened. */
    readonly points: readonly number[];
  }

  /** One point where two layers cross. */
  export interface ICrossing {
    /** The two layers' names, the inner first. */
    readonly layers: readonly [string, string];

    /** World X. */
    readonly x: number;

    /** World Z. */
    readonly z: number;
  }
}
