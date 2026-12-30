import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationDisc } from "./ISeparationDisc";
import { SEPARATION_SHARE } from "./SEPARATION_SHARE";
import { encloseSeparationCore } from "./encloseSeparationCore";
import { upperSum } from "./upperSum";

/**
 * Pack the corners, faces and edges of a convex core in the frame of the bone that
 * carries it.
 *
 * @param loops Corner indices of each face, counter-clockwise seen from outside.
 * @param disc The disc that grows the hull of the corners.
 */
export function assembleSeparationCore(
  transform: IAutoMoviePhysicalShape["transform"],
  points: readonly IAutoMovieVector3[],
  loops: readonly (readonly number[])[],
  normals: readonly IAutoMovieVector3[],
  radius: number,
  disc: ISeparationDisc | null = null,
): ISeparationCore {
  const { position, rotation } = transform;
  const count: number = points.length;
  const rotated = (rotation.x || rotation.y || rotation.z) &&
    (count !== 1 || points[0]!.x || points[0]!.y || points[0]!.z);
  const source = rotated ? new Float64Array(3 * count) : undefined;
  const turnedCoords: Float64Array = new Float64Array(3 * count);
  const vertices: Float64Array = new Float64Array(3 * count);
  const offsets: Float64Array = new Float64Array(3 * count);
  let largest = 0;
  let meanX: number = 0;
  let meanY: number = 0;
  let meanZ: number = 0;
  for (const [i, point] of points.entries()) {
    const turned: IAutoMovieVector3 = rotateVector(rotation, point);
    const o: number = 3 * i;
    if (source) {
      largest = Math.max(largest, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
      source[o] = point.x;
      source[o + 1] = point.y;
      source[o + 2] = point.z;
    }
    turnedCoords[o] = turned.x;
    turnedCoords[o + 1] = turned.y;
    turnedCoords[o + 2] = turned.z;
    meanX += turned.x / count;
    meanY += turned.y / count;
    meanZ += turned.z / count;
    vertices[o] = position.x + turned.x;
    vertices[o + 1] = position.y + turned.y;
    vertices[o + 2] = position.z + turned.z;
  }
  const centre: Float64Array = Float64Array.of(
    position.x + meanX,
    position.y + meanY,
    position.z + meanZ,
  );
  // The stored centre may have lost part of the mean. Keep the original
  // translation and corners for exact queries. Bound the rounding left
  // in each coordinate of the sum with FastTwoSum.
  const shifted: boolean = meanX !== 0 || meanY !== 0 || meanZ !== 0;
  const drift: number = shifted
    ? hypotBinary64(
        residual(position.x, meanX, centre[0]!),
        residual(position.y, meanY, centre[1]!),
        residual(position.z, meanZ, centre[2]!),
      )
    : 0;
  let around: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const o: number = 3 * i;
    const ox: number = turnedCoords[o]! - meanX;
    const oy: number = turnedCoords[o + 1]! - meanY;
    const oz: number = turnedCoords[o + 2]! - meanZ;
    offsets[o] = ox;
    offsets[o + 1] = oy;
    offsets[o + 2] = oz;
    around = Math.max(around, hypotBinary64(ox, oy, oz));
  }

  // When adding the translation can consume a support feature, keep
  // the same topology with its original points, planes and axis too.
  const magnitude = Math.max(Math.abs(position.x), Math.abs(position.y), Math.abs(position.z));
  // The disc and its circumscribed hull must always share an origin.
  const split = disc ? disc.outer.local !== undefined :
    count > 1 && magnitude > 0 && 64 * Number.EPSILON * magnitude >= SEPARATION_SHARE * around;
  const localStarts: number[] | undefined = split ? [] : undefined;
  const faces: Float64Array = new Float64Array(4 * loops.length);
  const starts: Int32Array = new Int32Array(loops.length + 1);
  const edges: number[] = [], sides: number[] = [];
  if (count === 2) pushEdge(0, 1, -1, -1);
  if (loops.length > 0) {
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
    for (const [f, loop] of loops.entries())
      for (const [i, from] of loop.entries()) {
        const to: number = loop[(i + 1) % loop.length]!;
        const other: number | undefined = beside.get(to * count + from);
        if (other === undefined || from < to) pushEdge(from, to, f, other ?? -1);
      }
  }
  function pushEdge(
    from: number,
    to: number,
    face: number,
    other: number,
  ): void {
    const ex: number = offsets[3 * to]! - offsets[3 * from]!;
    const ey: number = offsets[3 * to + 1]! - offsets[3 * from + 1]!;
    const ez: number = offsets[3 * to + 2]! - offsets[3 * from + 2]!;
    const length: number = hypotBinary64(ex, ey, ez);
    // A box without thickness has edges without length.
    if (length === 0) return;
    const x: number = ex /
      length, y: number = ey /
      length, z: number = ez /
      length;
    localStarts?.push(3 * from);
    edges.push(
      vertices[3 * from]!,
      vertices[3 * from + 1]!,
      vertices[3 * from + 2]!,
      x,
      y,
      z,
    );
    sides.push(face, other);
    if (face < 0) {
      edges.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
      return;
    }
    const nx: number = faces[4 *
      face]!, ny: number = faces[4 * face +
      1]!, nz: number = faces[4 * face +
      2]!;
    // Faces merged within a tolerance can leave an edge without its twin. The
    // half circle outside the face then holds every normal the edge can have.
    const mx: number = other < 0 ? -nx : faces[4 * other]!;
    const my: number = other < 0 ? -ny : faces[4 * other + 1]!;
    const mz: number = other < 0 ? -nz : faces[4 * other + 2]!;
    const outX: number = y * nz -
      z * ny, outY: number = z * nx -
      x * nz, outZ: number = x * ny -
      y * nx;
    const opposed: boolean = nx * mx + ny * my + nz * mz <=
      -1 + SEPARATION_SHARE;
    edges.push(
      nx,
      ny,
      nz,
      mx,
      my,
      mz,
      opposed ? outX : nx + mx,
      opposed ? outY : ny + my,
      opposed ? outZ : nz + mz,
    );
  }
  const packed: Float64Array = Float64Array.from(edges);
  const middle = split ? Float64Array.of(meanX, meanY, meanZ) : centre;
  const capsule: Float64Array = encloseSeparationCore(
    offsets,
    middle,
    packed,
    around,
  );
  const wide: number = disc === null ? 0 : disc.radius;
  // Bound the displacement between the ideal and stored ball centres
  // as well as the subtractions, norms and final additions.
  // For a unit quaternion the two cross products and final sums cost
  // at most 16 eps times the input one-norm per component. Bound that
  // norm by three times the largest component, then the vector error
  // by twice the component error. Include gradual underflow.
  const turnError = source ? 128 * (Number.EPSILON * largest + Number.MIN_VALUE) : 0;
  const extent: number = upperSum(around + drift + wide + radius, turnError);
  const reach: number = shifted
    ? extent + 16 * (Number.EPSILON * extent + Number.MIN_VALUE)
    : extent;
  const extrusion = extrusionAxis(points, loops);
  const core: ISeparationCore = {
    ...(extrusion && { extrusion }),
    count,
    vertices,
    faces,
    starts,
    loops: Int32Array.from(loops.flat()),
    edges: packed,
    sides: Int32Array.from(sides),
    radius,
    disc,
    centre,
    offsets,
    ...((shifted || source) && { origin: Float64Array.of(position.x, position.y, position.z), corners: turnedCoords }),
    ...(source && { source, turnError, turns: Float64Array.of(rotation.x, rotation.y, rotation.z, rotation.w) }),
    reach,
    axis: capsule.slice(0, 6),
    girth: upperSum(capsule[6]! + drift + wide + radius, turnError),
    tolerance: SEPARATION_SHARE * (around + wide),
  };
  if (!localStarts) return core;
  const localEdges = packed.slice();
  for (const [edge, from] of localStarts.entries())
    for (let k = 0; k < 3; ++k) localEdges[15 * edge + k] = turnedCoords[from + k]!;
  const localFaces = faces.slice();
  for (const [face, loop] of loops.entries()) {
    const o = 4 * face;
    let support = -Infinity;
    for (const vertex of loop)
      support = Math.max(support, faces[o]! * turnedCoords[3 * vertex]! +
        faces[o + 1]! * turnedCoords[3 * vertex + 1]! + faces[o + 2]! * turnedCoords[3 * vertex + 2]!);
    localFaces[o + 3] = support;
  }
  const local: ISeparationCore = {
    ...core, vertices: turnedCoords, edges: localEdges, faces: localFaces, centre: middle,
    ...(disc && { disc: { ...disc, outer: disc.outer.local! } }),
    ...((shifted || source) && { origin: new Float64Array(3) }),
  };
  const axis = core.axis.slice();
  const translation = core.origin ?? core.centre;
  for (let i = 0; i < 6; ++i) axis[i]! += translation[i % 3]!;
  return { ...core, axis, local };
}

function residual(a: number, b: number, sum: number): number {
  return Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
}

/**
 * Recognize a convex polygon times an interval before turning its vertices.
 * The caps have opposite windings with an arbitrary starting corner. Match
 * their coordinates exactly so even a slightly tapered solid keeps its edges.
 */
function extrusionAxis(
  points: readonly IAutoMovieVector3[],
  loops: readonly (readonly number[])[],
): "x" | "y" | "z" | undefined {
  const n = points.length / 2;
  if (n <= 4 || loops.length !== n + 2) return undefined;
  let first: readonly number[] | undefined;
  let second: readonly number[] | undefined;
  for (const loop of loops) {
    if (loop.length === 4) continue;
    if (loop.length !== n || second) return undefined;
    if (first) second = loop;
    else first = loop;
  }
  if (!first || !second) return undefined;
  const a = points[first[0]!]!;
  const b = points[second[0]!]!;
  for (const axis of ["x", "y", "z"] as const) {
    if (a[axis] === b[axis]) continue;
    const u = axis === "x" ? "y" : "x";
    const v = axis === "z" ? "y" : "z";
    const start = second.findIndex((j) => points[j]![u] === a[u] && points[j]![v] === a[v]);
    if (start < 0) continue;
    let i = 0;
    for (; i < n; ++i) {
      const p = points[first[i]!]!;
      const q = points[second[(start + n - i) % n]!]!;
      if (p[axis] !== a[axis] || q[axis] !== b[axis] || p[u] !== q[u] || p[v] !== q[v]) break;
    }
    if (i === n) return axis;
  }
  return undefined;
}
