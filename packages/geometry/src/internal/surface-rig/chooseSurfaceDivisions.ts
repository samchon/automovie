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
  if (!Number.isFinite(deviation) || deviation <= 0)
    throw new Error("a surface network needs a positive deviation");
  // Cache cages by division count within one search so doubled steps (2, 4, ...)
  // are never built twice.
  const sampled: Map<number, IAutoMovieSurfaceCage> = new Map();
  function cageAt(count: number): IAutoMovieSurfaceCage {
    let cage: IAutoMovieSurfaceCage | undefined = sampled.get(count);
    if (cage === undefined) {
      cage = sample(count);
      sampled.set(count, cage);
    }
    return cage;
  }
  let divisions: number = 1;
  let distance: number = measure(cageAt(1), cageAt(2));
  while (distance > deviation) {
    const next: number = Math.max(
      divisions + 1,
      Math.min(
        2 * divisions,
        Math.ceil(divisions * Math.sqrt(distance / deviation)),
      ),
    );
    const found: number = measure(cageAt(next), cageAt(2 * next));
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
  const fineFaces: readonly (readonly number[])[] = fine.cage.faces;
  const coarseFaces: readonly (readonly number[])[] = coarse.cage.faces;
  const coarseTargets: readonly number[] = coarse.targets;
  const fineTargets: readonly number[] = fine.targets;
  for (let face: number = 0; face < fineFaces.length; ++face) {
    const vertices: readonly number[] = fineFaces[face]!;
    const corners = fine.corners[face]!;
    for (let k: number = 0; k < vertices.length; ++k) {
      const vertex: number = vertices[k]!;
      const { face: at, u, v }: IAutoMovieSubdivisionParameter =
        locateSurfaceCoordinate({ cage: coarse, coordinate: corners[k]! });
      const w0: number = (1 - u) * (1 - v);
      const w1: number = u * (1 - v);
      const w2: number = u * v;
      const w3: number = (1 - u) * v;
      const cf: readonly number[] = coarseFaces[at]!;
      const fv: number = 3 * vertex;
      let gx: number = -fineTargets[fv]!;
      let gy: number = -fineTargets[fv + 1]!;
      let gz: number = -fineTargets[fv + 2]!;
      if (cf.length === 4) {
        const c0: number = 3 * cf[0]!, c1: number = 3 * cf[1]!, c2: number = 3 * cf[2]!, c3: number = 3 * cf[3]!;
        gx += w0 * coarseTargets[c0]!;
        gx += w1 * coarseTargets[c1]!;
        gx += w2 * coarseTargets[c2]!;
        gx += w3 * coarseTargets[c3]!;
        gy += w0 * coarseTargets[c0 + 1]!;
        gy += w1 * coarseTargets[c1 + 1]!;
        gy += w2 * coarseTargets[c2 + 1]!;
        gy += w3 * coarseTargets[c3 + 1]!;
        gz += w0 * coarseTargets[c0 + 2]!;
        gz += w1 * coarseTargets[c1 + 2]!;
        gz += w2 * coarseTargets[c2 + 2]!;
        gz += w3 * coarseTargets[c3 + 2]!;
      } else {
        for (let i: number = 0; i < cf.length; ++i) {
          const wi: number = i === 0 ? w0 : i === 1 ? w1 : i === 2 ? w2 : w3;
          const ci: number = 3 * cf[i]!;
          gx += wi * coarseTargets[ci]!;
          gy += wi * coarseTargets[ci + 1]!;
          gz += wi * coarseTargets[ci + 2]!;
        }
      }
      const d: number = hypotBinary64(gx, gy, gz);
      if (d > largest) largest = d;
    }
  }
  return (4 / 3) * largest;
}
