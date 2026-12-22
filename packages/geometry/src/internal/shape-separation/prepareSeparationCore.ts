import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparationCore } from "./ISeparationCore";
import { SEPARATION_BOX_LOOPS } from "./SEPARATION_BOX_LOOPS";
import { encloseSeparationCore } from "./encloseSeparationCore";

/** Coplanarity of a feature, relative to the size of its solid. */
const FLATNESS: number = 1e-9;

/** Prepare a shape once, in the frame of the bone that carries it. */
export function prepareSeparationCore(shape: IAutoMoviePhysicalShape): ISeparationCore {
  if (shape.kind === "sphere") return assemble(shape, [{ x: 0, y: 0, z: 0 }], [], [], shape.radius);
  if (shape.kind === "capsule")
    return assemble(shape, shape.halfLength > 0
      ? [{ x: 0, y: -shape.halfLength, z: 0 }, { x: 0, y: shape.halfLength, z: 0 }]
      : [{ x: 0, y: 0, z: 0 }], [], [], shape.radius);
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    const corners: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < 8; ++i)
      corners.push({ x: i & 1 ? x : -x, y: i & 2 ? y : -y, z: i & 4 ? z : -z });
    return assemble(shape, corners, SEPARATION_BOX_LOOPS, SEPARATION_BOX_LOOPS.map((_, face) => {
      const sign: number = face % 2 ? -1 : 1;
      return { x: face < 2 ? sign : 0, y: face >> 1 === 1 ? sign : 0, z: face > 3 ? sign : 0 };
    }), 0);
  }
  const hull = readPhysicalShapeHull(shape);
  if (hull.faces.length === 0)
    throw new RangeError(`Hull ${shape.id} spans no volume, so nothing separates from it.`);
  const { vertices } = hull;
  // A face's corners are the hull's vertices. A copied hull keeps their
  // coordinates and not their identity.
  const loops: number[][] = hull.faces.map(({ loop }) => loop.map((corner) =>
    vertices.findIndex(({ x, y, z }) => x === corner.x && y === corner.y && z === corner.z)));
  return assemble(shape, vertices, loops, hull.faces.map(({ normal }) => normal), 0);
}

function assemble(
  shape: IAutoMoviePhysicalShape,
  points: readonly IAutoMovieVector3[],
  loops: readonly (readonly number[])[],
  normals: readonly IAutoMovieVector3[],
  radius: number,
): ISeparationCore {
  const { position, rotation } = shape.transform;
  const count: number = points.length;
  const vertices: Float64Array = new Float64Array(3 * count);
  const centre: Float64Array = new Float64Array(3);
  for (const [i, point] of points.entries()) {
    const turned: IAutoMovieVector3 = rotateVector(rotation, point);
    vertices[3 * i] = position.x + turned.x;
    vertices[3 * i + 1] = position.y + turned.y;
    vertices[3 * i + 2] = position.z + turned.z;
    for (let k: number = 0; k < 3; ++k) centre[k]! += vertices[3 * i + k]! / count;
  }
  let around: number = 0;
  for (let i: number = 0; i < count; ++i)
    around = Math.max(around, Math.hypot(vertices[3 * i]! - centre[0]!,
      vertices[3 * i + 1]! - centre[1]!, vertices[3 * i + 2]! - centre[2]!));

  const faces: Float64Array = new Float64Array(4 * loops.length);
  const starts: Int32Array = new Int32Array(loops.length + 1);
  const beside: Map<number, number> = new Map();
  for (const [f, loop] of loops.entries()) {
    const normal: IAutoMovieVector3 = rotateVector(rotation, normals[f]!);
    faces.set([normal.x, normal.y, normal.z], 4 * f);
    let offset: number = -Infinity;
    for (const [i, vertex] of loop.entries()) {
      offset = Math.max(offset, normal.x * vertices[3 * vertex]! +
        normal.y * vertices[3 * vertex + 1]! + normal.z * vertices[3 * vertex + 2]!);
      beside.set(vertex * count + loop[(i + 1) % loop.length]!, f);
    }
    faces[4 * f + 3] = offset;
    starts[f + 1] = starts[f]! + loop.length;
  }

  const edges: number[] = [], sides: number[] = [];
  if (count === 2) pushEdge(0, 1, -1, -1);
  for (const [f, loop] of loops.entries())
    for (const [i, from] of loop.entries()) {
      const to: number = loop[(i + 1) % loop.length]!;
      const other: number | undefined = beside.get(to * count + from);
      if (other === undefined || from < to) pushEdge(from, to, f, other ?? -1);
    }
  function pushEdge(from: number, to: number, face: number, other: number): void {
    const ex: number = vertices[3 * to]! - vertices[3 * from]!;
    const ey: number = vertices[3 * to + 1]! - vertices[3 * from + 1]!;
    const ez: number = vertices[3 * to + 2]! - vertices[3 * from + 2]!;
    const length: number = Math.hypot(ex, ey, ez);
    // A box without thickness has edges without length.
    if (length === 0) return;
    const x: number = ex / length, y: number = ey / length, z: number = ez / length;
    edges.push(vertices[3 * from]!, vertices[3 * from + 1]!, vertices[3 * from + 2]!, x, y, z);
    sides.push(face, other);
    if (face < 0) {
      edges.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
      return;
    }
    const nx: number = faces[4 * face]!, ny: number = faces[4 * face + 1]!, nz: number = faces[4 * face + 2]!;
    // Faces merged within a tolerance can leave an edge without its twin. The
    // half circle outside the face then holds every normal the edge can have.
    const mx: number = other < 0 ? -nx : faces[4 * other]!;
    const my: number = other < 0 ? -ny : faces[4 * other + 1]!;
    const mz: number = other < 0 ? -nz : faces[4 * other + 2]!;
    const outX: number = y * nz - z * ny, outY: number = z * nx - x * nz, outZ: number = x * ny - y * nx;
    const opposed: boolean = nx * mx + ny * my + nz * mz <= -1 + FLATNESS;
    edges.push(nx, ny, nz, mx, my, mz, opposed ? outX : nx + mx, opposed ? outY : ny + my, opposed ? outZ : nz + mz);
  }
  const packed: Float64Array = Float64Array.from(edges);
  const capsule: Float64Array = encloseSeparationCore(vertices, centre, packed);
  return {
    count, vertices, faces, starts, loops: Int32Array.from(loops.flat()), edges: packed, sides: Int32Array.from(sides),
    radius, centre, reach: around + radius, axis: capsule.slice(0, 6), girth: capsule[6]! + radius, tolerance: FLATNESS * around,
  };
}
