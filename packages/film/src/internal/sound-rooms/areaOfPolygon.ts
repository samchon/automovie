import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const { cross, length, subtract } = AutoMovieGeometryVector3;

/** Area of a planar polygon from the length of its summed triangle normals. */
export function areaOfPolygon(outline: readonly IAutoMovieVector3[]): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let i: number = 2; i < outline.length; ++i) {
    const turn: IAutoMovieVector3 = cross(
      subtract(outline[i - 1]!, outline[0]!),
      subtract(outline[i]!, outline[0]!),
    );
    x += turn.x;
    y += turn.y;
    z += turn.z;
  }
  return length({ x, y, z }) / 2;
}
