import type { IAutoMovieConicHermiteField } from "../../../geometry/curve/IAutoMovieConicHermiteField";


/** Final projective reading of the bounded numeric inverse. */
export interface Located {
  /** Final point and log probabilities. */
  reading: IAutoMovieConicHermiteField.IProjective<number>;
  /** Native clock; null only for an explicit endpoint. */
  clock: number | null;
  /** Explicit selected position. */
  position: "first" | "interior" | "last";
}
