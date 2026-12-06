import type { IAutoMovieVector3 } from "@automovie/interface";

import { SOCK_FACE_PADDING } from "./SOCK_FACE_PADDING";

/** The padding along each axis, added and subtracted at every endpoint. */
export const SOCK_FACE_PADDING_AXES: readonly IAutoMovieVector3[] = [
  { x: SOCK_FACE_PADDING, y: 0, z: 0 },
  { x: 0, y: SOCK_FACE_PADDING, z: 0 },
  { x: 0, y: 0, z: SOCK_FACE_PADDING },
];
