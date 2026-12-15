import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";
import { add as addVector3 } from "../../vectors/vector3/add";
import { cross as crossVector3 } from "../../vectors/vector3/cross";
import { dot as dotVector3 } from "../../vectors/vector3/dot";
import { length as lengthVector3 } from "../../vectors/vector3/length";
import { scale as scaleVector3 } from "../../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../../vectors/vector3/subtract";
import type { IGjkSimplex } from "./IGjkSimplex";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import { reduceGjkSimplex } from "./reduceGjkSimplex";

// Re-entrancy-guarded overwritten GJK witness simplex pair; nested calls
// (such as a support callback invoking `physicalShapeGjkWitness`) allocate fresh.
let sharedWitnessSimplices: [IGjkSimplex, IGjkSimplex] | undefined = [
  createGjkSimplex(),
  createGjkSimplex(),
];

/**
 * Closest distance and a witness point on the second support-mapped solid.
 *
 * Uses the point and radius query's simplex reduction, keeping second-solid
 * vertices for the witness.
 */
export function physicalShapeGjkWitness(
  a: AutoMovieCorePhysicsGjkTypes.Support,
  b: AutoMovieCorePhysicsGjkTypes.Support,
  tolerance: number,
): IPhysicalShapeGjkWitnessResult {
  const borrowed: [IGjkSimplex, IGjkSimplex] | undefined =
    sharedWitnessSimplices;
  sharedWitnessSimplices = undefined;
  const simplex: IGjkSimplex =
    borrowed !== undefined ? borrowed[0] : createGjkSimplex();
  const candidate: IGjkSimplex =
    borrowed !== undefined ? borrowed[1] : createGjkSimplex();
  simplex.count = 0;
  candidate.count = 0;
  try {
    function difference(direction: IAutoMovieVector3): IDifference {
      const second: IAutoMovieVector3 = {
        ...b(scaleVector3(direction, -1)),
      };
      const first: IAutoMovieVector3 = a(direction);
      return {
        x: first.x - second.x,
        y: first.y - second.y,
        z: first.z - second.z,
        second,
      };
    }
    const start: IDifference = difference({ x: 0, y: -1, z: 0 });
    appendGjkSimplex(simplex, start.x, start.y, start.z, start.second);
    let ax: number = start.x;
    let ay: number = start.y;
    let az: number = start.z;
    let distance: number = lengthVector3({ x: ax, y: ay, z: az });
    for (let i: number = 0; i < 128 && distance > tolerance; ++i) {
      const scale: number = 1 / distance;
      const nx: number = ax * scale;
      const ny: number = ay * scale;
      const nz: number = az * scale;
      const p: IDifference = difference({ x: nx * -1, y: ny * -1, z: nz * -1 });
      if (distance - (p.x * nx + p.y * ny + p.z * nz) <= tolerance) break;
      copySimplex(simplex, candidate);
      appendGjkSimplex(candidate, p.x, p.y, p.z, p.second);
      if (!reduceGjkSimplex(candidate))
        return {
          distance: 0,
          point: witnessPoint(candidate, { x: 0, y: 0, z: 0 }),
        };
      const length: number = lengthVector3({
        x: candidate.closestX,
        y: candidate.closestY,
        z: candidate.closestZ,
      });
      if (length >= distance) break;
      copySimplex(candidate, simplex);
      distance = length;
      ax = candidate.closestX;
      ay = candidate.closestY;
      az = candidate.closestZ;
    }
    return { distance, point: witnessPoint(simplex, { x: ax, y: ay, z: az }) };
  } finally {
    if (borrowed !== undefined) {
      borrowed[0].count = 0;
      borrowed[0].sources.length = 0;
      borrowed[0].stagedSources.length = 0;
      borrowed[1].count = 0;
      borrowed[1].sources.length = 0;
      borrowed[1].stagedSources.length = 0;
      sharedWitnessSimplices = borrowed;
    }
  }
}

/** Map a point of the reduced difference simplex back to the second solid. */
function witnessPoint(
  simplex: IGjkSimplex,
  at: IAutoMovieVector3,
): IAutoMovieVector3 {
  const corners: IAutoMovieVector3[] = [];

  for (let i: number = 0; i < simplex.count; ++i) {
    corners.push({
      x: simplex.points[3 * i]!,
      y: simplex.points[3 * i + 1]!,
      z: simplex.points[3 * i + 2]!,
    });
  }
  const [a, b, c, d] = corners;
  const start: IAutoMovieVector3 = simplex.sources[0]!;
  if (b === undefined) return start;
  const u: IAutoMovieVector3 = subtractVector3(b, a!);
  const p: IAutoMovieVector3 = subtractVector3(at, a!);
  function along(corner: number, weight: number): IAutoMovieVector3 {
    return scaleVector3(
      subtractVector3(simplex.sources[corner]!, start),
      weight,
    );
  }
  if (c === undefined)
    return addVector3(
      start,
      along(
        1,
        dotVector3(p, u) / dotVector3(u, u),
      ),
    );

  const v: IAutoMovieVector3 = subtractVector3(c, a!);
  const normal: IAutoMovieVector3 = crossVector3(u, v);
  if (d === undefined) {
    const area: number = dotVector3(normal, normal);
    return addVector3(
      start,
      addVector3(
        along(
          1,
          dotVector3(
            crossVector3(p, v),
            normal,
          ) / area,
        ),
        along(
          2,
          dotVector3(
            crossVector3(u, p),
            normal,
          ) / area,
        ),
      ),
    );
  }
  const w: IAutoMovieVector3 = subtractVector3(d, a!);
  const volume: number = dotVector3(normal, w);
  return addVector3(
    start,
    addVector3(
      along(
        1,
        dotVector3(p, crossVector3(v, w)) /
          volume,
      ),
      addVector3(
        along(
          2,
          dotVector3(p, crossVector3(w, u)) /
            volume,
        ),
        along(3, dotVector3(p, normal) / volume),
      ),
    ),
  );
}

/** Copy one simplex into another. */
function copySimplex(from: IGjkSimplex, to: IGjkSimplex): void {
  to.points.set(from.points);
  for (let i: number = 0; i < from.count; ++i) to.sources[i] = from.sources[i];
  to.count = from.count;
}

/** A support point of the solids' difference with the second solid's. */
interface IDifference {
  x: number;
  y: number;
  z: number;
  second: IAutoMovieVector3;
}

/** Closest distance and the witness point on the second solid. */
interface IPhysicalShapeGjkWitnessResult {
  distance: number;
  point: IAutoMovieVector3;
}
