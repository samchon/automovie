import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Concentric rectangles about the Y axis, open at both ends. */
export function declareRectangularTube(
  width: number,
  height: number,
  depth: number,
  wall: number,
): IAutoMovieModelShapeLoft {
  const halfWidth: number = width / 2;
  const halfDepth: number = depth / 2;
  const sections = (x: number, z: number): IAutoMovieVector3[][] =>
    [0, height].map((y) => [
      { x, y, z },
      { x: -x, y, z },
      { x: -x, y, z: -z },
      { x, y, z: -z },
    ]);
  return {
    type: "loft",
    closed: true,
    outer: sections(halfWidth, halfDepth),
    inner: sections(halfWidth - wall, halfDepth - wall),
  };
}
