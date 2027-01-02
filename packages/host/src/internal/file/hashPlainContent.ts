import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { hashBytes } from "./hashBytes";

/**
 * Hash the same framed bytes as AutoMovieCompiler.encode. The synchronous
 * hash consumes the exact view before it can escape, so no copy is needed.
 */
export function hashPlainContent(value: unknown): string {
  return hashBytes(
    AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes,
  );
}
