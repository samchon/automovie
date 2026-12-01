import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { readRotatedVector } from "../../math/internal/readRotatedVector";
import type { AutoMovieEnginePhysicsGjkTypes } from "../AutoMovieEnginePhysicsGjkTypes";
import { PhysicalShapeGjkImplementationData } from "./PhysicalShapeGjkImplementationData";

/*
 * Internal implementations shared by the one-function entry modules.
 */
/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapeGjkImplementation: IPhysicalShapeGjkImplementation = {
  physicalShapeGjk,
  physicalShapeGjkWitness,
  physicalShapeGjkSolid,
  physicalShapeGjkCast,
};

/*
 * Closest distance and a witness on the second support-mapped solid. Uses the
 * same simplex reduction as the point/radius query. Original second-solid
 * vertices are retained alongside the simplex for its witness.
 */
function physicalShapeGjkWitness(
  a: AutoMovieEnginePhysicsGjkTypes.Support,
  b: AutoMovieEnginePhysicsGjkTypes.Support,
  tolerance: number,
): IPhysicalShapeGjkWitnessResult {
  // Its own simplices, since the support callbacks could query again.
  const simplex: ISimplex = createSimplex();
  const candidate: ISimplex = createSimplex();
  let second: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let px: number = 0;
  let py: number = 0;
  let pz: number = 0;
  function difference(direction: IAutoMovieVector3): void {
    second = b(AutoMovieEngineVector3.scale(direction, -1));
    const first: IAutoMovieVector3 = a(direction);
    px = first.x - second.x;
    py = first.y - second.y;
    pz = first.z - second.z;
  }
  difference({ x: 0, y: -1, z: 0 });
  append(simplex, px, py, pz, second);
  let ax: number = px;
  let ay: number = py;
  let az: number = pz;
  let distance: number = AutoMovieEngineVector3.length({ x: ax, y: ay, z: az });
  for (let i: number = 0; i < 128 && distance > tolerance; ++i) {
    const scale: number = 1 / distance;
    const nx: number = ax * scale;
    const ny: number = ay * scale;
    const nz: number = az * scale;
    difference({ x: nx * -1, y: ny * -1, z: nz * -1 });
    if (distance - (px * nx + py * ny + pz * nz) <= tolerance) break;
    copySimplex(simplex, candidate);
    append(candidate, px, py, pz, second);
    if (!reduce(candidate))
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

/*
 * A placed shape as a solid: a sphere's centre, a capsule's axis ends, a
 * box's corners or a hull's vertices in the world, widened by the sphere's or
 * the capsule's radius.
 * Parameter pose: The shape's parent pose, world metres.
 * Parameter shape: The shape.
 * Returns: The solid.
 */
function physicalShapeGjkSolid(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      shape.transform.position,
    ),
  );
  // One record per placed vertex: the rotated offset is read into the sum
  // directly (`readRotatedVector`), with the same arithmetic as rotating it
  // and adding the centre.
  function place(p: IAutoMovieVector3): IAutoMovieVector3 {
    return readRotatedVector(rotation, p, placedRecord, centre);
  }
  if (shape.kind === "sphere")
    return { points: [centre], radius: shape.radius };
  if (shape.kind === "capsule")
    return {
      points: [
        place({ x: 0, y: -shape.halfLength, z: 0 }),
        place({ x: 0, y: shape.halfLength, z: 0 }),
      ],
      radius: shape.radius,
    };
  if (shape.kind === "box") {
    const h: IAutoMovieVector3 = shape.halfExtents;
    const points: IAutoMovieVector3[] = [];
    for (const x of [-h.x, h.x])
      for (const y of [-h.y, h.y])
        for (const z of [-h.z, h.z]) points.push(place({ x, y, z }));
    return { points, radius: 0 };
  }
  if (shape.kind === "hull")
    return { points: shape.points.map(place), radius: 0 };
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/*
 * The solid a shape sweeps between two placements, as a convex hull: both
 * placements' core points, widened by the larger radius and by a further
 * margin, the most any point of the shape strays from the straight chord
 * between its two places over the motion.
 * Parameter from: The shape at one end.
 * Parameter to: The same shape at the other end, in the same frame.
 * Parameter stray: The margin, metres, not negative.
 * Returns: The cast.
 */
function physicalShapeGjkCast(
  from: AutoMovieEnginePhysicsGjkTypes.ISolid,
  to: AutoMovieEnginePhysicsGjkTypes.ISolid,
  stray: number,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  return {
    points: [...from.points, ...to.points],
    radius: Math.max(from.radius, to.radius) + stray,
  };
}

/*
 * Bounds on the signed distance between two convex solids, each the convex hull
 * of a few world points (its core) widened by a radius: a sphere is its centre
 * widened, a capsule its axis, a box its corners and a hull its vertices, and a
 * cast, the solid a shape sweeps between two placements, the union of the two
 * placements' cores (the convex hull of both, `CastHullShape` in Bullet and
 * tesseract, whose support is the larger of the two placements').
 *
 * The cores' distance is found by the Gilbert-Johnson-Keerthi algorithm
 * (Gilbert, Johnson and Keerthi 1988, IEEE J Robot Autom 4:193; van den Bergen
 * 2003, "Collision Detection in Interactive 3D Environments", ch. 4; the
 * simplex's nearest point by its Voronoi regions, Ericson 2005, "Real-Time
 * Collision Detection", 5.1.5 and 5.1.6). Each iteration's simplex point `v`
 * nearest the origin of the cores' difference bounds the distance from above,
 * `|v|`, and the support `w` of the difference along `-v` from below, `v . w /
 *
 * |v|`, since every point of the difference lies on the far side of the plane
 *
 * Through `w` normal to `v`. Each bound less the two radii bounds the solids'
 * signed distance while the cores are apart; where the cores meet no lower
 * bound is given.
 *
 * The iteration stops when the gap between the two bounds is under `GAP`, when
 * the lower bound reaches the caller's `floor` (certified) or the upper bound
 * falls below it (it cannot be), or when an iteration brings `v` no nearer the
 * origin, which in exact arithmetic it always does: the simplices are subsets
 * of the cores' finitely many vertex differences and `|v|` strictly falls, so
 * the iteration ends, each step costing a scan of both cores' points.
 *
 * A caller that queries the same pair again passes the `axis` an earlier
 * reading of it returned (Jolt's `ioV`, `GJKClosestPoint.h`
 * `GetClosestPoints`). The first support is read along it: the support of the
 * cores' difference along any direction bounds their distance from below, and
 * where that alone shows the cores apart and settles the `floor` the reading
 * ends there, one support of each core instead of an iteration from an
 * arbitrary vertex pair. Otherwise that support point, a point of the
 * difference, starts the simplex.
 * Parameter a: One solid.
 * Parameter b: The other.
 * Parameter floor: The distance the caller asks whether the solids keep, metres;
 * the iteration stops once that is settled. Absent, it runs to `GAP`.
 * Parameter axis: A direction from the second solid toward the first, any
 * nonzero length, prepared by the caller; absent or zero, the iteration starts
 * from the two first points.
 * Returns: The bounds, metres: `lower` is negative infinity where the cores
 * meet. Where they are apart, `axis` is the direction the reading ended on.
 */
function physicalShapeGjk(
  a: AutoMovieEnginePhysicsGjkTypes.ISolid,
  b: AutoMovieEnginePhysicsGjkTypes.ISolid,
  floor?: number,
  axis?: IAutoMovieVector3,
): AutoMovieEnginePhysicsGjkTypes.IBound {
  const radius: number = a.radius + b.radius;
  let vx: number;
  let vy: number;
  let vz: number;
  let lower: number = 0;
  if (axis === undefined || (axis.x === 0 && axis.y === 0 && axis.z === 0)) {
    const p: IAutoMovieVector3 = a.points[0]!;
    const q: IAutoMovieVector3 = b.points[0]!;
    vx = p.x - q.x;
    vy = p.y - q.y;
    vz = p.z - q.z;
  } else {
    // JoltPhysics 7f019b7, Jolt/Geometry/GJKClosestPoint.h, GetClosestPoints:
    // the support along the prepared axis, and its early out once the
    // separation along it exceeds the caller's limit (`dot * dot > v_len_sq *
    // inMaxDistSq`), here the floor. Jolt returns the axis unchanged there.
    const p: IAutoMovieVector3 = support(a.points, -axis.x, -axis.y, -axis.z);
    const q: IAutoMovieVector3 = support(b.points, axis.x, axis.y, axis.z);
    vx = p.x - q.x;
    vy = p.y - q.y;
    vz = p.z - q.z;
    lower = Math.max(
      0,
      (axis.x * vx + axis.y * vy + axis.z * vz) /
        Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z),
    );
    if (floor !== undefined && lower > 0 && lower - radius >= floor)
      return finish(
        lower,
        AutoMovieEngineVector3.length({ x: vx, y: vy, z: vz }),
        radius,
        axis,
      );
  }

  // The query owns its simplex and the reduction state on it; Jolt keeps
  // its simplex in fixed arrays the same way (`mY`).
  const simplex: ISimplex = distanceSimplex;
  simplex.count = 0;
  append(simplex, vx, vy, vz, undefined);
  let squared: number = vx * vx + vy * vy + vz * vz;
  for (;;) {
    const upper: number = Math.sqrt(squared);
    if (upper <= PhysicalShapeGjkImplementationData.ZERO)
      return { lower: -Infinity, upper: -radius };
    const p: IAutoMovieVector3 = support(a.points, -vx, -vy, -vz);
    const q: IAutoMovieVector3 = support(b.points, vx, vy, vz);
    const wx: number = p.x - q.x;
    const wy: number = p.y - q.y;
    const wz: number = p.z - q.z;
    lower = Math.max(lower, (vx * wx + vy * wy + vz * wz) / upper);
    if (
      upper - lower <= PhysicalShapeGjkImplementationData.GAP ||
      (floor !== undefined &&
        (lower - radius >= floor || upper - radius < floor))
    )
      return finish(lower, upper, radius, { x: vx, y: vy, z: vz });
    append(simplex, wx, wy, wz, undefined);
    if (!reduce(simplex)) return { lower: -Infinity, upper: -radius };
    const after: number =
      simplex.closestX * simplex.closestX + simplex.closestY * simplex.closestY + simplex.closestZ * simplex.closestZ;
    if (after >= squared)
      return finish(lower, upper, radius, { x: vx, y: vy, z: vz });
    vx = simplex.closestX;
    vy = simplex.closestY;
    vz = simplex.closestZ;
    squared = after;
  }
}

/*
 * A placed shape's support mapping read in its own frame: the direction is
 * turned into the shape's frame, one support point is taken there (a box by
 * the signs of the direction, a capsule from its nearer axis end, a sphere at
 * its centre, a hull by one scan of its vertices), widened by the radius along
 * the direction, and placed back in the world. No vertex is placed until it is
 * the answer. JoltPhysics 7f019b7, `Jolt/Geometry/ConvexSupport.h`, lines
 * 14-30, `TransformedConvexObject`. `physicalShapeGjkWitness` reads it.
 */
export function physicalShapeGjkSupportPhysics(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): AutoMovieEnginePhysicsGjkTypes.Support {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      shape.transform.position,
    ),
  );
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  return (direction: IAutoMovieVector3): IAutoMovieVector3 => {
    const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      direction,
    );
    let local: IAutoMovieVector3;
    if (shape.kind === "sphere") local = { x: 0, y: 0, z: 0 };
    else if (shape.kind === "capsule")
      local = { x: 0, y: d.y >= 0 ? shape.halfLength : -shape.halfLength, z: 0 };
    else if (shape.kind === "box") {
      const h: IAutoMovieVector3 = shape.halfExtents;
      local = {
        x: d.x >= 0 ? h.x : -h.x,
        y: d.y >= 0 ? h.y : -h.y,
        z: d.z >= 0 ? h.z : -h.z,
      };
    } else {
      let best: IAutoMovieVector3 = shape.points[0]!;
      let most: number = -Infinity;
      for (const p of shape.points) {
        const dot: number = p.x * d.x + p.y * d.y + p.z * d.z;
        if (dot > most) {
          most = dot;
          best = p;
        }
      }
      local = best;
    }
    const length: number = Math.hypot(d.x, d.y, d.z);
    const widened: IAutoMovieVector3 =
      radius > 0 && length > 0
        ? {
            x: local.x + (d.x / length) * radius,
            y: local.y + (d.y / length) * radius,
            z: local.z + (d.z / length) * radius,
          }
        : local;
    return readRotatedVector(rotation, widened, placedRecord, centre);
  };
}

/*
 * A rotated offset added to its centre.
 */
function placedRecord(
  x: number,
  y: number,
  z: number,
  centre: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: centre.x + x, y: centre.y + y, z: centre.z + z };
}

/*
 * The solids `physicalShapeGjk` reads, the bounds it gives, and the placed
 * shapes and casts it reads them from.
 */

/*
 * Map a point of the reduced difference simplex back to the second solid.
 */
function witnessPoint(
  simplex: ISimplex,
  at: IAutoMovieVector3,
): IAutoMovieVector3 {
  const corners: IAutoMovieVector3[] = [];
  const sources: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  for (let i: number = 0; i < simplex.count; ++i) {
    const corner: IAutoMovieVector3 = {
      x: simplex.points[3 * i]!,
      y: simplex.points[3 * i + 1]!,
      z: simplex.points[3 * i + 2]!,
    };
    corners.push(corner);
    sources.set(corner, simplex.sources[i]!);
  }
  const [a, b, c, d] = corners;
  const start: IAutoMovieVector3 = sources.get(a!)!;
  if (b === undefined) return start;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a!);
  const p: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at, a!);
  function along(point: IAutoMovieVector3, weight: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(sources.get(point)!, start),
      weight,
    );
  }
  if (c === undefined)
    return AutoMovieEngineVector3.add(
      start,
      along(
        b,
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
          b,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(p, v),
            normal,
          ) / area,
        ),
        along(
          c,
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
        b,
        AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(v, w)) /
          volume,
      ),
      AutoMovieEngineVector3.add(
        along(
          c,
          AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(w, u)) /
            volume,
        ),
        along(d, AutoMovieEngineVector3.dot(p, normal) / volume),
      ),
    ),
  );
}

/*
 * The bounds of a finished iteration.
 */
function finish(
  lower: number,
  upper: number,
  radius: number,
  axis: IAutoMovieVector3,
): AutoMovieEnginePhysicsGjkTypes.IBound {
  return {
    lower: lower > 0 ? lower - radius : -Infinity,
    upper: upper - radius,
    axis,
  };
}

/*
 * The point of a set farthest along a direction.
 */
function support(
  points: readonly IAutoMovieVector3[],
  x: number,
  y: number,
  z: number,
): IAutoMovieVector3 {
  let best: IAutoMovieVector3 = points[0]!;
  let most: number = best.x * x + best.y * y + best.z * z;
  for (let i: number = 1; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    const dot: number = p.x * x + p.y * y + p.z * z;
    if (dot > most) {
      most = dot;
      best = p;
    }
  }
  return best;
}

/*
 * A simplex of the cores' difference: up to four points, packed as x, y, z in
 * `points`, with each point's second-solid support in `sources` where the
 * witness query keeps them. JoltPhysics 7f019b7 keeps its simplex the same
 * way, in fixed arrays (`Jolt/Geometry/GJKClosestPoint.h`, `mY`, `mP`, `mQ`),
 * so an iteration allocates nothing.
 */
interface ISimplex {
  points: Float64Array;
  count: number;
  sources: (IAutoMovieVector3 | undefined)[];

  /*
   * The last reduction's point nearest the origin, and the slots of the
   * feature it lies on, in the order the simplex keeps them.
   */
  closestX: number;
  closestY: number;
  closestZ: number;
  kept: Int8Array;
  keptCount: number;

  /*
   * Staging for a cut and for the best face of a tetrahedron.
   */
  staged: Float64Array;
  stagedSources: (IAutoMovieVector3 | undefined)[];
  bestKept: Int8Array;
}

/*
 * A new, empty simplex.
 */
function createSimplex(): ISimplex {
  return {
    points: new Float64Array(12),
    count: 0,
    sources: [],
    closestX: 0,
    closestY: 0,
    closestZ: 0,
    kept: new Int8Array(3),
    keptCount: 0,
    staged: new Float64Array(12),
    stagedSources: [],
    bestKept: new Int8Array(3),
  };
}

/*
 * Add a point to a simplex.
 */
function append(
  simplex: ISimplex,
  x: number,
  y: number,
  z: number,
  source: IAutoMovieVector3 | undefined,
): void {
  const at: number = 3 * simplex.count;
  simplex.points[at] = x;
  simplex.points[at + 1] = y;
  simplex.points[at + 2] = z;
  simplex.sources[simplex.count] = source;
  ++simplex.count;
}

/*
 * Copy one simplex into another.
 */
function copySimplex(from: ISimplex, to: ISimplex): void {
  to.points.set(from.points);
  for (let i: number = 0; i < from.count; ++i) to.sources[i] = from.sources[i];
  to.count = from.count;
}

/*
 * The tetrahedron's faces, each with the vertex opposite it: `[p, q, r, s]`,
 * `[p, r, s, q]`, `[p, s, q, r]` and `[q, s, r, p]` of its slots 0 to 3.
 */
const FACES: Int8Array = new Int8Array([0, 1, 2, 3, 0, 2, 3, 1, 0, 3, 1, 2, 1, 3, 2, 0]);

/*
 * The point of a simplex's hull nearest the origin, read into `closest`, and
 * the simplex cut in place to the fewest of its points whose hull holds it
 * (Ericson 2005, 5.1.5 for a triangle, 5.1.6 for a tetrahedron). False, with
 * the simplex unchanged, where a tetrahedron holds the origin.
 */
function reduce(simplex: ISimplex): boolean {
  const points: Float64Array = simplex.points;
  if (simplex.count === 2) {
    segment(simplex, points, 0, 1);
    cut(simplex);
    return true;
  }
  if (simplex.count === 3) {
    triangle(simplex, points, 0, 1, 2);
    cut(simplex);
    return true;
  }
  let found: boolean = false;
  let least: number = Infinity;
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  let bestCount: number = 0;
  for (let f: number = 0; f < 16; f += 4) {
    if (
      !outside(points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!, FACES[f + 3]!)
    )
      continue;
    triangle(simplex, points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!);
    const d: number =
      simplex.closestX * simplex.closestX + simplex.closestY * simplex.closestY + simplex.closestZ * simplex.closestZ;
    if (d < least) {
      least = d;
      found = true;
      bx = simplex.closestX;
      by = simplex.closestY;
      bz = simplex.closestZ;
      bestCount = simplex.keptCount;
      simplex.bestKept.set(simplex.kept);
    }
  }
  if (!found) return false;
  simplex.closestX = bx;
  simplex.closestY = by;
  simplex.closestZ = bz;
  simplex.keptCount = bestCount;
  simplex.kept.set(simplex.bestKept);
  cut(simplex);
  return true;
}

/*
 * Keep only the slots `kept` names, in its order.
 */
function cut(simplex: ISimplex): void {
  const points: Float64Array = simplex.points;
  for (let i: number = 0; i < simplex.keptCount; ++i) {
    const from: number = 3 * simplex.kept[i]!;
    simplex.staged[3 * i] = points[from]!;
    simplex.staged[3 * i + 1] = points[from + 1]!;
    simplex.staged[3 * i + 2] = points[from + 2]!;
    simplex.stagedSources[i] = simplex.sources[simplex.kept[i]!];
  }
  for (let i: number = 0; i < 3 * simplex.keptCount; ++i) points[i] = simplex.staged[i]!;
  for (let i: number = 0; i < simplex.keptCount; ++i)
    simplex.sources[i] = simplex.stagedSources[i];
  simplex.count = simplex.keptCount;
}

/*
 * A segment's point nearest the origin, and the endpoints that hold it.
 */
function segment(simplex: ISimplex, points: Float64Array, p: number, q: number): void {
  const px: number = points[3 * p]!;
  const py: number = points[3 * p + 1]!;
  const pz: number = points[3 * p + 2]!;
  const pqx: number = points[3 * q]! - px;
  const pqy: number = points[3 * q + 1]! - py;
  const pqz: number = points[3 * q + 2]! - pz;
  const length: number = pqx * pqx + pqy * pqy + pqz * pqz;
  const t: number =
    length > 0
      ? Math.min(1, Math.max(0, -(px * pqx + py * pqy + pz * pqz) / length))
      : 0;
  if (t <= 0) {
    simplex.kept[0] = p;
    simplex.keptCount = 1;
  } else if (t >= 1) {
    simplex.kept[0] = q;
    simplex.keptCount = 1;
  } else {
    simplex.kept[0] = p;
    simplex.kept[1] = q;
    simplex.keptCount = 2;
  }
  simplex.closestX = px + pqx * t;
  simplex.closestY = py + pqy * t;
  simplex.closestZ = pz + pqz * t;
}

/*
 * A triangle's point nearest the origin by its Voronoi regions (Ericson 2005,
 * `ClosestPtPointTriangle`, with the point at the origin), and the vertices of
 * the feature it lies on.
 */
function triangle(simplex: ISimplex, points: Float64Array, a: number, b: number, c: number): void {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const bx: number = points[3 * b]!;
  const by: number = points[3 * b + 1]!;
  const bz: number = points[3 * b + 2]!;
  const cx: number = points[3 * c]!;
  const cy: number = points[3 * c + 1]!;
  const cz: number = points[3 * c + 2]!;
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const d1: number = -(abx * ax + aby * ay + abz * az);
  const d2: number = -(acx * ax + acy * ay + acz * az);
  if (d1 <= 0 && d2 <= 0) return vertex(simplex, a, ax, ay, az);
  const d3: number = -(abx * bx + aby * by + abz * bz);
  const d4: number = -(acx * bx + acy * by + acz * bz);
  if (d3 >= 0 && d4 <= d3) return vertex(simplex, b, bx, by, bz);
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const s: number = d1 / (d1 - d3);
    return edge(simplex, a, b, ax + abx * s, ay + aby * s, az + abz * s);
  }
  const d5: number = -(abx * cx + aby * cy + abz * cz);
  const d6: number = -(acx * cx + acy * cy + acz * cz);
  if (d6 >= 0 && d5 <= d6) return vertex(simplex, c, cx, cy, cz);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const s: number = d2 / (d2 - d6);
    return edge(simplex, a, c, ax + acx * s, ay + acy * s, az + acz * s);
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const s: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return edge(
      simplex, b,
      c,
      bx + (cx - bx) * s,
      by + (cy - by) * s,
      bz + (cz - bz) * s,
    );
  }
  const sum: number = va + vb + vc;
  if (Math.abs(sum) <= 0) {
    // A triangle of no area: the nearest of its three edges, the first where
    // no distance compares (a NaN coordinate).
    let least: number = Infinity;
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    let first: number = a;
    let second: number = a;
    let count: number = 0;
    for (const [p, q] of [
      [a, b],
      [b, c],
      [a, c],
    ] as const) {
      segment(simplex, points, p, q);
      const d: number =
        simplex.closestX * simplex.closestX + simplex.closestY * simplex.closestY + simplex.closestZ * simplex.closestZ;
      if (d < least) {
        least = d;
        nx = simplex.closestX;
        ny = simplex.closestY;
        nz = simplex.closestZ;
        first = simplex.kept[0]!;
        second = simplex.kept[1]!;
        count = simplex.keptCount;
      }
    }
    if (count === 0) return segment(simplex, points, a, b);
    simplex.closestX = nx;
    simplex.closestY = ny;
    simplex.closestZ = nz;
    simplex.kept[0] = first;
    simplex.kept[1] = second;
    simplex.keptCount = count;
    return;
  }
  const v: number = vb / sum;
  const w: number = vc / sum;
  simplex.closestX = ax + (abx * v + acx * w);
  simplex.closestY = ay + (aby * v + acy * w);
  simplex.closestZ = az + (abz * v + acz * w);
  simplex.kept[0] = a;
  simplex.kept[1] = b;
  simplex.kept[2] = c;
  simplex.keptCount = 3;
}

/*
 * The nearest point at one vertex.
 */
function vertex(simplex: ISimplex, i: number, x: number, y: number, z: number): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.keptCount = 1;
}

/*
 * The nearest point on one edge.
 */
function edge(simplex: ISimplex, i: number, j: number, x: number, y: number, z: number): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.kept[1] = j;
  simplex.keptCount = 2;
}

/*
 * Whether the origin lies outside a tetrahedron's face `abc`, on the side away
 * from its fourth vertex `d`; a face of a flat tetrahedron counts as outside,
 * so its nearest point is still read (Ericson 2005, `PointOutsideOfPlane`).
 */
function outside(
  points: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
): boolean {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const ux: number = points[3 * b]! - ax;
  const uy: number = points[3 * b + 1]! - ay;
  const uz: number = points[3 * b + 2]! - az;
  const wx: number = points[3 * c]! - ax;
  const wy: number = points[3 * c + 1]! - ay;
  const wz: number = points[3 * c + 2]! - az;
  const nx: number = uy * wz - uz * wy;
  const ny: number = uz * wx - ux * wz;
  const nz: number = ux * wy - uy * wx;
  const origin: number = -(ax * nx + ay * ny + az * nz);
  const fourth: number =
    (points[3 * d]! - ax) * nx +
    (points[3 * d + 1]! - ay) * ny +
    (points[3 * d + 2]! - az) * nz;
  return fourth === 0 || origin * fourth < 0;
}
interface IPhysicalShapeGjkImplementation {
  physicalShapeGjk: typeof physicalShapeGjk;
  physicalShapeGjkWitness: typeof physicalShapeGjkWitness;
  physicalShapeGjkSolid: typeof physicalShapeGjkSolid;
  physicalShapeGjkCast: typeof physicalShapeGjkCast;
}

interface IPhysicalShapeGjkWitnessResult {
  distance: number;
  point: IAutoMovieVector3;
}
