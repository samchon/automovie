import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The four outward centre views, along world `-x`, `+x`, `-z` and `+z`.
 */
export const CENTRE_VIEWS: readonly (readonly [string, IAutoMovieVector3])[] = [
  ["center-x-minus", { x: -1, y: 0, z: 0 }],
  ["center-x-plus", { x: 1, y: 0, z: 0 }],
  ["center-z-minus", { x: 0, y: 0, z: -1 }],
  ["center-z-plus", { x: 0, y: 0, z: 1 }],
];
