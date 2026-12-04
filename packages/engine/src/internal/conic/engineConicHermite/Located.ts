import type { IAutoMovieConicHermiteField } from "@automovie/interface";

/*
 * A final projective reading of the unchanged bounded numeric inverse.
 */
export interface Located {
  /*
   * Same final point/log probabilities.
   */
  reading: IAutoMovieConicHermiteField.IProjective<number>;
  /*
   * Null only for an explicit endpoint.
   */
  clock: number | null;
  /*
   * Explicit selected position.
   */
  position: "first" | "interior" | "last";
}
