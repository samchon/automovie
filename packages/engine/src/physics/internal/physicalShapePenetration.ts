import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { type IPlacedShapeSupport, placeShapeSupport } from "./placeShapeSupport";
import { readShapeSupport } from "./readShapeSupport";

/*
 * How deep two overlapping convex colliders interpenetrate: the shortest
 * translation that separates them, its unit direction from the first toward the
 * second and each one's deepest point, by the Expanding Polytope Algorithm (van
 * den Bergen 2003, "Collision Detection in Interactive 3D Environments",
 * section 4.3.8) on the Minkowski difference `A - B`, seeded by GJK's
 * intersection simplex (Gilbert, Johnson and Keerthi 1988).
 *
 * GJK walks simplices of `A - B` toward the origin. EPA winds the resulting
 * tetrahedron consistently and grows the hull around the origin. It then adds
 * support points beyond the nearest face until the support gap meets the
 * tolerance, a bounded resource fills, or a new face turns toward the origin.
 * EPA reads polytopes. The pair contact hands it a round shape's core
 * (`physicalShapePairContact`). The nearest face's distance is the depth,
 * its outward normal the direction, and the barycentric coordinates of the
 * projection on its facet weight the two shapes' support points into their
 * witnesses. Null when no positive-depth overlap is found.
 * Parameter poseA: The first shape's parent pose, world metres.
 * Parameter shapeA: The first shape.
 * Parameter poseB: The second shape's parent pose, world metres.
 * Parameter shapeB: The second shape.
 * Returns: The penetration, or null when the shapes do not overlap.
 */
export function physicalShapePenetration(
  poseA: IAutoMovieRigidTransform,
  shapeA: IAutoMoviePhysicalShape,
  poseB: IAutoMovieRigidTransform,
  shapeB: IAutoMoviePhysicalShape,
): physicalShapePenetration.IResult | null {
  const placedA: IPlacedShapeSupport = placeShapeSupport(poseA, shapeA);
  const placedB: IPlacedShapeSupport = placeShapeSupport(poseB, shapeB);
  function support(d: IAutoMovieVector3): IVertex {
    const a: IAutoMovieVector3 = readShapeSupport(placedA, shapeA, d);
    const b: IAutoMovieVector3 = readShapeSupport(
      placedB,
      shapeB,
      AutoMovieEngineVector3.scale(d, -1),
    );
    return { p: AutoMovieEngineVector3.subtract(a, b), a, b };
  }
  const simplex: IVertex[] | null = enclose(support);
  if (simplex === null) return null;
  const scale: number = Math.max(
    ...simplex.map((v: IVertex): number => AutoMovieEngineVector3.length(v.p)),
  );
  const tolerance: number = 1e-10 * scale;
  const roundoff: number = PLANE_ROUNDOFF * scale;

  // Bullet3 d3afe76132fc (`btGjkEpa2.cpp`, zlib) winds the entire tetrahedron
  // from its signed volume. A face through the origin cannot orient itself by
  // its plane distance, but the opposite vertex still determines its winding.
  const vertices: IVertex[] = [...simplex];
  const base: IFace | null = face(vertices, 0, 1, 2);
  const reverse: boolean =
    base !== null &&
    AutoMovieEngineVector3.dot(
      base.normal,
      AutoMovieEngineVector3.subtract(vertices[3]!.p, vertices[0]!.p),
    ) > 0;
  let faces: IFace[] = [];
  for (const f of [
    base,
    face(vertices, 0, 3, 1),
    face(vertices, 0, 2, 3),
    face(vertices, 1, 3, 2),
  ])
    if (f !== null) faces.push(reverse ? flip(f) : f);

  // The expansion stops as Jolt's does (`EPAPenetrationDepth.h`,
  // `GetPenetrationDepthStepEPA`, and `EPAConvexHullBuilder.h`, Jolt Physics
  // in Godot 7c97c2977, MIT): when the support no longer passes the nearest
  // face by the tolerance; when the hull holds `MAXIMUM_POINTS` points, would
  // hold more than `MAXIMUM_FACES` faces or meets a horizon longer than
  // `MAXIMUM_EDGES`; or when a new face faces the origin after enclosure.
  // An origin-facing face before enclosure is instead the next face to grow.
  // Each stop keeps the last nearest face, so the work remains bounded.
  // Only polytopes come here, including the cores of round shapes. Support
  // along a face's normal is one of finitely many vertices. Once all vertices
  // beyond the face are in the hull, only roundoff remains in the support gap.
  // Jolt's EPAConvexHullBuilder keeps reusable horizon and triangle storage.
  // Alternate the face lists while keeping this solver's existing order.
  let next: IFace[] = [];
  let horizon: Uint16Array | undefined;
  let nearest: IFace | null = null;
  while (faces.length > 0) {
    nearest = faces[0]!;
    for (let i: number = 1; i < faces.length; ++i) {
      const candidate: IFace = faces[i]!;
      if (candidate.distance < nearest.distance) nearest = candidate;
    }
    const v: IVertex = support(nearest.normal);
    if (
      AutoMovieEngineVector3.dot(v.p, nearest.normal) - nearest.distance <
        tolerance ||
      vertices.length >= MAXIMUM_POINTS
    )
      break;
    const index: number = vertices.push(v) - 1;
    // Three edges per face can be pending until opposite edges cancel.
    horizon ??= new Uint16Array(6 * MAXIMUM_FACES);
    let edgeCount: number = 0;
    let faceCount: number = 0;
    for (const f of faces) {
      const from: IAutoMovieVector3 = vertices[f.a]!.p;
      const facing: number =
        f.normal.x * (v.p.x - from.x) +
        f.normal.y * (v.p.y - from.y) +
        f.normal.z * (v.p.z - from.z);
      // MuJoCo da8449a12f4c (`horizonRec`, Apache-2.0) keeps faces whose
      // visibility is within roundoff. Cancelling their edges would open the
      // horizon on a coplanar face and create a spurious triangle.
      if (facing > roundoff) {
        edgeCount = edge(horizon, edgeCount, f.a, f.b);
        edgeCount = edge(horizon, edgeCount, f.b, f.c);
        edgeCount = edge(horizon, edgeCount, f.c, f.a);
      } else next[faceCount++] = f;
    }
    if (edgeCount > MAXIMUM_EDGES) break;
    const enclosesOrigin: boolean = nearest.distance > roundoff;
    let defect: boolean = false;
    for (let i: number = 0; i < edgeCount; ++i) {
      const f: IFace | null = face(
        vertices,
        horizon[2 * i]!,
        horizon[2 * i + 1]!,
        index,
      );
      if (f === null) continue;
      if (enclosesOrigin && f.distance < 0) {
        defect = true;
        break;
      }
      next[faceCount++] = f;
    }
    if (defect || faceCount > MAXIMUM_FACES) break;
    next.length = faceCount;
    const previous: IFace[] = faces;
    faces = next;
    next = previous;
  }
  if (nearest === null || nearest.distance <= 0) return null;

  // The origin's projection on the nearest face, in barycentric weights.
  const p: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    nearest.normal,
    nearest.distance,
  );
  let witness: IFace = nearest;
  let weights: [number, number, number] = barycentric(
    p,
    vertices[nearest.a]!.p,
    vertices[nearest.b]!.p,
    vertices[nearest.c]!.p,
  );
  // Jolt Physics 7f019b736a52 (`EPAConvexHullBuilder.h`, MIT) uses the
  // coplanar triangle that contains the projection of the origin. Retain the
  // closest plane for depth and use the containing triangle for its witnesses.
  if (
    weights[0] < -BARYCENTRIC_ROUNDOFF ||
    weights[1] < -BARYCENTRIC_ROUNDOFF ||
    weights[2] < -BARYCENTRIC_ROUNDOFF
  ) {
    const coplanarDistance: number = 4 * roundoff;
    for (const candidate of faces) {
      if (
        candidate === nearest ||
        Math.abs(candidate.distance - nearest.distance) > coplanarDistance ||
        Math.abs(candidate.normal.x - nearest.normal.x) > COPLANAR_ROUNDOFF ||
        Math.abs(candidate.normal.y - nearest.normal.y) > COPLANAR_ROUNDOFF ||
        Math.abs(candidate.normal.z - nearest.normal.z) > COPLANAR_ROUNDOFF
      )
        continue;
      const projected: [number, number, number] = barycentric(
        p,
        vertices[candidate.a]!.p,
        vertices[candidate.b]!.p,
        vertices[candidate.c]!.p,
      );
      if (
        projected[0] >= -BARYCENTRIC_ROUNDOFF &&
        projected[1] >= -BARYCENTRIC_ROUNDOFF &&
        projected[2] >= -BARYCENTRIC_ROUNDOFF
      ) {
        witness = candidate;
        weights = projected;
        break;
      }
    }
  }
  const [u, v, w]: [number, number, number] = weights;
  const first: IVertex = vertices[witness.a]!;
  const second: IVertex = vertices[witness.b]!;
  const third: IVertex = vertices[witness.c]!;
  return {
    depth: nearest.distance,
    normal: nearest.normal,
    pointA: weigh(first.a, second.a, third.a, u, v, w),
    pointB: weigh(first.b, second.b, third.b, u, v, w),
  };
}

/*
 * Companion types of physicalShapePenetration.
 */
export namespace physicalShapePenetration {
  /*
   * A penetration between two convex colliders, world metres.
   */
  export interface IResult {
    /*
     * The shortest separating translation's length, metres.
     */
    depth: number;

    /*
     * Its unit direction, from the first shape toward the second.
     */
    normal: IAutoMovieVector3;

    /*
     * The first shape's deepest point.
     */
    pointA: IAutoMovieVector3;

    /*
     * The second shape's deepest point.
     */
    pointB: IAutoMovieVector3;
  }
}

/*
 * A vertex of the Minkowski difference with the support points it came from.
 */
interface IVertex {
  /*
   * The difference point, `a - b`.
   */
  p: IAutoMovieVector3;

  /*
   * The first shape's support point.
   */
  a: IAutoMovieVector3;

  /*
   * The second shape's support point.
   */
  b: IAutoMovieVector3;
}

/*
 * An EPA face: vertex indices wound outward, its unit normal and its distance
 * from the origin.
 */
interface IFace {
  /*
   * First vertex.
   */
  a: number;

  /*
   * Second vertex.
   */
  b: number;

  /*
   * Third vertex.
   */
  c: number;

  /*
   * Outward unit normal.
   */
  normal: IAutoMovieVector3;

  /*
   * Distance from the origin along the normal, metres.
   */
  distance: number;
}

/*
 * The most points the hull may hold, as Jolt's `cMaxPoints`.
 */
const MAXIMUM_POINTS: number = 128;

/*
 * The most faces the hull may hold, as Jolt's `cMaxTriangles`.
 */
const MAXIMUM_FACES: number = 256;

/*
 * The longest horizon one new point may open, as Jolt's `cMaxEdgeLength`.
 */
const MAXIMUM_EDGES: number = 128;

/* Binary64 roundoff in a signed plane distance, relative to its scale. */
const PLANE_ROUNDOFF: number = 8 * Number.EPSILON;

/* Roundoff when comparing unit normals on the same supporting plane. */
const COPLANAR_ROUNDOFF: number = 4 * PLANE_ROUNDOFF;

/* Dimensionless guard for the products and division in a barycentric solve. */
const BARYCENTRIC_ROUNDOFF: number = 1e-10;

/*
 * Add one directed edge or remove its opposite while preserving boundary order.
 */
function edge(
  horizon: Uint16Array,
  count: number,
  from: number,
  to: number,
): number {
  for (let i: number = 0; i < count; ++i)
    if (horizon[2 * i] === to && horizon[2 * i + 1] === from) {
      horizon.copyWithin(2 * i, 2 * (i + 1), 2 * count);
      return count - 1;
    }
  horizon[2 * count] = from;
  horizon[2 * count + 1] = to;
  return count + 1;
}

/*
 * A face on three vertices as wound, its unit normal by the right-hand rule and
 * its signed distance from the origin along it; null when degenerate.
 */
function face(
  vertices: readonly IVertex[],
  a: number,
  b: number,
  c: number,
): IFace | null {
  const pa: IAutoMovieVector3 = vertices[a]!.p;
  let n: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.subtract(vertices[b]!.p, pa),
    AutoMovieEngineVector3.subtract(vertices[c]!.p, pa),
  );
  const length: number = AutoMovieEngineVector3.length(n);
  if (length <= 0) return null;
  n = { x: n.x / length, y: n.y / length, z: n.z / length };
  return { a, b, c, normal: n, distance: AutoMovieEngineVector3.dot(n, pa) };
}

/*
 * A face wound the other way.
 */
function flip(f: IFace): IFace {
  return {
    a: f.a,
    b: f.c,
    c: f.b,
    normal: AutoMovieEngineVector3.scale(f.normal, -1),
    distance: -f.distance,
  };
}

/*
 * GJK's intersection test: a tetrahedron of the difference reaching or
 * enclosing the origin, or null.
 */
function enclose(support: (d: IAutoMovieVector3) => IVertex): IVertex[] | null {
  let d: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  let simplex: IVertex[] = [support(d)];
  d = AutoMovieEngineVector3.scale(simplex[0]!.p, -1);
  for (let iteration: number = 0; iteration < 64; iteration++) {
    if (AutoMovieEngineVector3.length(d) <= 0) return null;
    const v: IVertex = support(d);
    if (AutoMovieEngineVector3.dot(v.p, d) <= 0) return null;
    simplex = [...simplex, v];
    const next: IStep = step(simplex);
    if (next.enclosed) return simplex;
    simplex = next.simplex;
    d = next.direction;
  }
  return null;
}

/*
 * One GJK simplex reduction: the sub-simplex nearest the origin and the next
 * search direction.
 */
interface IStep {
  /*
   * Whether the tetrahedron encloses the origin.
   */
  enclosed: boolean;

  /*
   * The kept simplex, newest vertex last.
   */
  simplex: IVertex[];

  /*
   * The next search direction.
   */
  direction: IAutoMovieVector3;
}

/*
 * Reduce a simplex, newest vertex last, toward the origin (Ericson 2005,
 * section 9.5).
 */
function step(simplex: IVertex[]): IStep {
  function triple(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.cross(AutoMovieEngineVector3.cross(a, b), c);
  }
  function line(b: IVertex, a: IVertex): IStep {
    const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b.p, a.p);
    const ao: IAutoMovieVector3 = AutoMovieEngineVector3.scale(a.p, -1);
    if (AutoMovieEngineVector3.dot(ab, ao) <= 0)
      return { enclosed: false, simplex: [a], direction: ao };
    // The origin on the segment's line leaves no normal toward it: any
    // direction perpendicular to the segment completes the simplex.
    const toward: IAutoMovieVector3 = triple(ab, ao, ab);
    return {
      enclosed: false,
      simplex: [b, a],
      direction:
        AutoMovieEngineVector3.length(toward) > 0 ? toward : perpendicular(ab),
    };
  }
  function triangle(c: IVertex, b: IVertex, a: IVertex): IStep {
    const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b.p, a.p);
    const ac: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c.p, a.p);
    const ao: IAutoMovieVector3 = AutoMovieEngineVector3.scale(a.p, -1);
    const abc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(ab, ac);
    if (
      AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(abc, ac), ao) > 0
    )
      return AutoMovieEngineVector3.dot(ac, ao) > 0
        ? { enclosed: false, simplex: [c, a], direction: triple(ac, ao, ac) }
        : line(b, a);
    if (
      AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(ab, abc), ao) > 0
    )
      return line(b, a);
    return AutoMovieEngineVector3.dot(abc, ao) > 0
      ? { enclosed: false, simplex: [c, b, a], direction: abc }
      : {
          enclosed: false,
          simplex: [b, c, a],
          direction: AutoMovieEngineVector3.scale(abc, -1),
        };
  }
  if (simplex.length === 2) return line(simplex[0]!, simplex[1]!);
  if (simplex.length === 3)
    return triangle(simplex[0]!, simplex[1]!, simplex[2]!);
  const [d, c, b, a]: IVertex[] = simplex;
  const ao: IAutoMovieVector3 = AutoMovieEngineVector3.scale(a!.p, -1);
  const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b!.p, a!.p);
  const ac: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c!.p, a!.p);
  const ad: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(d!.p, a!.p);
  function outward(
    n: IAutoMovieVector3,
    other: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.dot(n, other) > 0
      ? AutoMovieEngineVector3.scale(n, -1)
      : n;
  }
  // FCL ae86ecde7880 (`simplexToPolytope4`, BSD-3-Clause) treats a starter
  // face through the origin separately. Let EPA enclose that boundary instead
  // of repeatedly reducing GJK to a face because of cancellation.
  function originOutside(normal: IAutoMovieVector3): boolean {
    const x: number = normal.x * ao.x;
    const y: number = normal.y * ao.y;
    const z: number = normal.z * ao.z;
    const side: number = x + y + z;
    return (
      side > 0 &&
      side > PLANE_ROUNDOFF * (Math.abs(x) + Math.abs(y) + Math.abs(z))
    );
  }
  if (originOutside(outward(AutoMovieEngineVector3.cross(ab, ac), ad)))
    return triangle(c!, b!, a!);
  if (originOutside(outward(AutoMovieEngineVector3.cross(ac, ad), ab)))
    return triangle(d!, c!, a!);
  if (originOutside(outward(AutoMovieEngineVector3.cross(ad, ab), ac)))
    return triangle(b!, d!, a!);
  return { enclosed: true, simplex, direction: { x: 0, y: 0, z: 0 } };
}

/*
 * A direction perpendicular to a nonzero vector.
 */
function perpendicular(v: IAutoMovieVector3): IAutoMovieVector3 {
  const seed: IAutoMovieVector3 =
    Math.abs(v.x) <= Math.abs(v.y) && Math.abs(v.x) <= Math.abs(v.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(v.y) <= Math.abs(v.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  return AutoMovieEngineVector3.cross(v, seed);
}

/*
 * A barycentric combination of three points.
 */
function weigh(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  u: number,
  v: number,
  w: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(a, u),
      AutoMovieEngineVector3.scale(b, v),
    ),
    AutoMovieEngineVector3.scale(c, w),
  );
}

/*
 * Barycentric weights of a point on the plane of a triangle (Ericson 2005,
 * section 3.4).
 */
function barycentric(
  p: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): [number, number, number] {
  const v0: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const v1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c, a);
  const v2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, a);
  const d00: number = AutoMovieEngineVector3.dot(v0, v0);
  const d01: number = AutoMovieEngineVector3.dot(v0, v1);
  const d11: number = AutoMovieEngineVector3.dot(v1, v1);
  const d20: number = AutoMovieEngineVector3.dot(v2, v0);
  const d21: number = AutoMovieEngineVector3.dot(v2, v1);
  const denominator: number = d00 * d11 - d01 * d01;
  if (Math.abs(denominator) <= 0) return [1, 0, 0];
  const v: number = (d11 * d20 - d01 * d21) / denominator;
  const w: number = (d00 * d21 - d01 * d20) / denominator;
  return [1 - v - w, v, w];
}
