import type {
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDivisions } from "./ISurfaceDivisions";
import { locateSurfaceCoordinate } from "./locateSurfaceCoordinate";

/**
 * Find how often to divide the counts of a surface network so that its faces
 * keep within a distance of the surface.
 *
 * A cage of twice the divisions has a point of the surface at the middle of
 * every edge and face of the coarser one, where a flat face is farthest from a
 * smooth surface. The distance falls with the square of the divisions, which
 * gives the next number to try. The finer points still lie a quarter of that
 * distance off themselves, since each is a mean over its own cell, so the whole
 * distance is four thirds of the measured one (Richardson 1911).
 *
 * A network that comes no nearer with twice the divisions keeps the fewer.
 *
 * @param deviation Largest permitted distance in metres.
 * @param sample The network's points at a number of divisions.
 */
export function chooseSurfaceDivisions(
  deviation: number,
  sample: (divisions: number) => IAutoMovieSurfaceCage,
): ISurfaceDivisions {
  if (!(deviation > 0))
    throw new Error("a surface network needs a positive deviation");
  let divisions: number = 1;
  let distance: number = measure(sample(1), sample(2));
  while (distance > deviation) {
    const next: number = Math.max(
      divisions + 1,
      Math.min(
        2 * divisions,
        Math.ceil(divisions * Math.sqrt(distance / deviation)),
      ),
    );
    const found: number = measure(sample(next), sample(2 * next));
    // A smooth part comes four times as near and a crease beside the grid twice.
    if (next === 2 * divisions && found >= distance)
      return { divisions, missed: distance };
    divisions = next;
    distance = found;
  }
  return { divisions, missed: null };
}

/** Largest distance between the points of a finer cage and a coarser one's faces at the same coordinates. */
function measure(
  coarse: IAutoMovieSurfaceCage,
  fine: IAutoMovieSurfaceCage,
): number {
  let largest: number = 0;
  fine.cage.faces.forEach((vertices, face) => {
    vertices.forEach((vertex, k) => {
      const { face: at, u, v }: IAutoMovieSubdivisionParameter =
        locateSurfaceCoordinate({ cage: coarse, coordinate: fine.corners[face]![k]! });
      const weights: number[] = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
      const gap = (axis: number): number =>
        coarse.cage.faces[at]!.reduce(
          (sum, corner, i) => sum + weights[i]! * coarse.targets[3 * corner + axis]!,
          -fine.targets[3 * vertex + axis]!,
        );
      largest = Math.max(largest, hypotBinary64(gap(0), gap(1), gap(2)));
    });
  });
  return (4 / 3) * largest;
}
