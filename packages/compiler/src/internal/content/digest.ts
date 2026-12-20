import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "./encode";

export function digest(value: unknown): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(encode(value).bytes);
}
