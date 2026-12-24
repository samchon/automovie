import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import type { IPatchRim } from "./IPatchRim";

/** Read what the boundaries keep onto their vertices. */
export function readPatchRim(
  boundaries: readonly (readonly IAutoMovieSurfacePatch.IBoundarySegment[])[],
): IPatchRim {
  const count: number = boundaries.reduce((sum, b) => sum + b.length, 0);
  const next: Int32Array = new Int32Array(count);
  const order: Uint8Array = new Uint8Array(count);
  const normals: Float64Array = new Float64Array(3 * count);
  const curvatures: Float64Array = new Float64Array(count);
  const gauss: Float64Array = new Float64Array(count);
  const flux: Float64Array = new Float64Array(3 * count);
  let first: number = 0;
  for (const boundary of boundaries) {
    const n: number = boundary.length;
    for (let i: number = 0; i < n; ++i) {
      const { start, neighbour } = boundary[i]!;
      const before = boundary[(i + n - 1) % n]!.neighbour;
      const v: number = first + i;
      const w: number = first + ((i + 1) % n);
      next[v] = w;
      if (neighbour !== undefined && before !== undefined) {
        order[v] =
          neighbour.curvatures === undefined || before.curvatures === undefined
            ? 1
            : 2;
        const normal: AutoMovieVector3Tuple = Vector.add(
          neighbour.normals[0],
          before.normals[1],
        );
        const length: number = Vector.norm(normal);
        for (let d: number = 0; d < 3; ++d)
          normals[3 * v + d] = length > 0 ? normal[d]! / length : 0;
        const behind: AutoMovieVector3Tuple = boundary[(i + n - 1) % n]!.start;
        const ahead: AutoMovieVector3Tuple = boundary[(i + 1) % n]!.start;
        const [sum, product] = bendAlong(
          start,
          ahead,
          neighbour.normals,
          neighbour.curvatures?.[0],
        );
        const [otherSum, otherProduct] = bendAlong(
          behind,
          start,
          before.normals,
          before.curvatures?.[1],
        );
        curvatures[v] = (sum + otherSum) / 2;
        gauss[v] = (product + otherProduct) / 2;
      }
      if (neighbour === undefined) continue;
      // Outward is the side away from the patch, which lies on the left.
      const along: AutoMovieVector3Tuple = Vector.sub(
        boundary[(i + 1) % n]!.start,
        start,
      );
      const length: number = Vector.norm(along);
      const [p, q] = neighbour.normals.map(
        (normal): AutoMovieVector3Tuple =>
          Vector.unit(Vector.cross(along, normal)) ?? [0, 0, 0],
      ) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
      for (let d: number = 0; d < 3; ++d) {
        flux[3 * v + d]! += (length * (2 * p[d]! + q[d]!)) / 6;
        flux[3 * w + d]! += (length * (p[d]! + 2 * q[d]!)) / 6;
      }
    }
    first += n;
  }
  return { next, order, normals, curvatures, gauss, flux };
}

/**
 * Sum and product of a surface's principal curvatures at a chord between two of
 * its points. The turn of the normal over the chord gives the bending along it
 * and the twist; the bending across it is what the given sum leaves, or none.
 */
function bendAlong(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  [first, last]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  given: number | undefined,
): [number, number] {
  const chord: AutoMovieVector3Tuple = Vector.sub(to, from);
  const square: number = Vector.dot(chord, chord);
  if (square === 0) return [given ?? 0, 0];
  const turn: AutoMovieVector3Tuple = Vector.sub(first, last);
  const across: AutoMovieVector3Tuple = Vector.cross(
    Vector.unit(Vector.add(first, last)) ?? [0, 0, 0],
    chord,
  );
  const along: number = Vector.dot(turn, chord) / square;
  const twist: number = Vector.dot(turn, across) / square;
  const sum: number = given ?? along;
  return [sum, along * (sum - along) - twist * twist];
}
