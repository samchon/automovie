import type {
  AutoMovieHumanHairColor,
  IAutoMovieMesh,
} from "@automovie/interface";

/** Sparse skin paint. Unlisted vertices keep their original surface colour. */
export interface IHumanBrowPaint {
  /** Borrowed immutable owner. Equal vertex counts or revision labels do not imply the same chart. */
  readonly bodyMesh: IAutoMovieMesh;
  readonly side: "left" | "right";
  readonly color: AutoMovieHumanHairColor;
  /** Strictly increasing indices in the prepared body's own vertex order. */
  readonly vertices: Uint32Array;
  /** One fraction of covered skin per listed vertex. */
  readonly coverage: Float32Array;
}
