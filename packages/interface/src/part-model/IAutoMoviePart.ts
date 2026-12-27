import type { IAutoMoviePartAssembly } from "./IAutoMoviePartAssembly";
import type { IAutoMoviePartFrameOnly } from "./IAutoMoviePartFrameOnly";
import type { IAutoMoviePartImport } from "./IAutoMoviePartImport";
import type { IAutoMoviePartLeaf } from "./IAutoMoviePartLeaf";

/** Reusable immutable part declaration: primitive leaf, empty frame, supplied import, or assembly. */
export type IAutoMoviePart =
  | IAutoMoviePartLeaf
  | IAutoMoviePartFrameOnly
  | IAutoMoviePartImport
  | IAutoMoviePartAssembly;
