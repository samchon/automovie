import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import type { IGjkSimplex } from "./IGjkSimplex";
import { reduceGjkSimplex } from "./reduceGjkSimplex";

/**
 * Closest distance and a witness point on the second support-mapped solid.
 *
 * Uses the point and radius query's simplex reduction, keeping second-solid
 * vertices for the witness.
 */
export function physicalShapeGjkWitness(
  a: AutoMovieEnginePhysicsGjkTypes.Support,
  b: AutoMovieEnginePhysicsGjkTypes.Support,
  tolerance: number,
): IPhysicalShapeGjkWitnessResult {
  // Its own simplices, since the support callbacks could query again.
  const simplex: IGjkSimplex = createGjkSimplex();
  const candidate: IGjkSimplex = createGjkSimplex();
  function difference(direction: IAutoMovieVector3): IDifference {
    const second: IAutoMovieVector3 = {
      ...b(AutoMovieEngineVector3.scale(direction, -1)),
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
  let distance: number = AutoMovieEngineVector3.length({ x: ax, y: ay, z: az });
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
    const length: number = AutoMovieEngineVector3.length({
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
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a!);
  const p: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at, a!);
  function along(corner: number, weight: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(simplex.sources[corner]!, start),
      weight,
    );
  }
  if (c === undefined)
    return AutoMovieEngineVector3.add(
      start,
      along(
        1,
        AutoMovieEngineVector3.dot(p, u) / AutoMovieEngineVector3.dot(u, u),
      ),
    );

  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c, a!);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
  if (d === undefined) {
    const area: number = AutoMovieEngineVector3.dot(normal, normal);
    return AutoMovieEngineVector3.add(
      start,
      AutoMovieEngineVector3.add(
        along(
          1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(p, v),
            normal,
          ) / area,
        ),
        along(
          2,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(u, p),
            normal,
          ) / area,
        ),
      ),
    );
  }
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(d, a!);
  const volume: number = AutoMovieEngineVector3.dot(normal, w);
  return AutoMovieEngineVector3.add(
    start,
    AutoMovieEngineVector3.add(
      along(
        1,
        AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(v, w)) /
          volume,
      ),
      AutoMovieEngineVector3.add(
        along(
          2,
          AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(w, u)) /
            volume,
        ),
        along(3, AutoMovieEngineVector3.dot(p, normal) / volume),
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
