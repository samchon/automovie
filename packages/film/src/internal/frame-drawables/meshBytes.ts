import {
  AutoMovieGeometryIndexBytes,
  AutoMovieGeometryNormalBytes,
  AutoMovieGeometryPositionBytes,
} from "@automovie/geometry";

/**
 * Buffer bytes of an indexed mesh with positions and normals.
 *
 * @param further Bytes of each vertex in its other streams.
 */
export function meshBytes(
  vertices: number,
  triangles: number,
  further: number,
): number {
  return vertices * (AutoMovieGeometryPositionBytes +
    AutoMovieGeometryNormalBytes +
    further) +
    triangles * 3 * AutoMovieGeometryIndexBytes;
}
