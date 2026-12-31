import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IOutsideSolid } from "./IOutsideSolid";
import { unionOutside } from "./unionOutside";

const BOX_FACES: readonly number[] = [
  0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5,
  6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
];

const PLANE_FACES: readonly number[] = [0, 1, 2, 0, 2, 3];

/**
 * Bound how far a rigid part's realized surface stands outside the union of a link's convex
 * solids, metres.
 *
 * Because distance to a convex set is convex across a triangle, the maximum over a triangle's
 * three vertices upper-bounds the triangle's distance to each solid, and taking the minimum
 * across solids bounds the union. Primitive shapes short-circuit analytically without
 * tessellating meshes: `box` and `plane` evaluate directly on their corners, and curved
 * primitives return `0` immediately when enclosed by any single convex solid (by matching
 * analytical dimensions or by zero outside distance at all 8 bounding-box corners).
 *
 * @returns `Infinity` when `solids` is empty.
 */
export function partOutside(
  part: IAutoMovieModelPart,
  toLink: IAutoMovieRigidTransform,
  solids: readonly IOutsideSolid[],
): number {
  if (solids.length === 0) return Infinity;
  const scale: IAutoMovieVector3 = part.transform?.scale ?? {
    x: 1,
    y: 1,
    z: 1,
  };
  const rigidToLink: IAutoMovieRigidTransform =
    part.transform === null
      ? toLink
      : prepareCompose(toLink)(asRigidFrame(part.transform));
  const place = preparePoint(rigidToLink);

  if (part.geometry.type === "primitive") {
    const analytic: number | null = primitiveOutside(
      part.geometry.shape,
      scale,
      rigidToLink,
      place,
      solids,
    );
    if (analytic !== null) return analytic;
  }

  const mesh: IAutoMovieMesh = realizeGeometry(part.geometry).mesh;
  const count: number = mesh.positions.length / 3;
  const scratch: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  function pointAt(vertex: number): IAutoMovieVector3 {
    scratch.x = mesh.positions[3 * vertex]! * scale.x;
    scratch.y = mesh.positions[3 * vertex + 1]! * scale.y;
    scratch.z = mesh.positions[3 * vertex + 2]! * scale.z;
    return place(scratch);
  }

  const used = referencedVertices(mesh.indices, count);
  if (used !== undefined && solids.length > 1) {
    const bound: number | null = unionOutside(count, mesh.indices, used, pointAt, solids);
    if (bound !== null) return bound;
  } else if (used !== undefined) {
    // For one convex solid the maximum over faces is the maximum over
    // referenced vertices. A union needs the original face grouping.
    const solid: IOutsideSolid = solids[0]!;
    let most: number = 0;
    for (let vertex: number = 0; vertex < count; ++vertex) {
      if (used !== null && used[vertex] === 0) continue;
      most = Math.max(most, solid.distance(pointAt(vertex)));
    }
    return most;
  }

  // Preserve vertex-major calls for fallible readers and malformed faces.
  // A missing corner leaves the offset unknown.
  const outside: readonly Float64Array[] = solids.map(
    (): Float64Array => new Float64Array(count),
  );
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const point: IAutoMovieVector3 = pointAt(vertex);
    for (const [index, solid] of solids.entries())
      outside[index]![vertex] = solid.distance(point);
  }
  return faceMaximum(outside, mesh.indices, count, false);
}

/** The original reduction for a complete table, including missing corners. */
function faceMaximum(
  outside: readonly Float64Array[],
  indices: ArrayLike<number> | null,
  count: number,
  primitive: boolean,
): number {
  const corners: number = indices?.length ?? count;
  let most: number = 0;
  for (let first: number = 0; first < corners; first += 3) {
    const a: number = indices?.[first] ?? first;
    const b: number = indices?.[first + 1] ?? first + 1;
    const c: number = indices?.[first + 2] ?? first + 2;
    let least: number = Infinity;
    for (const far of outside)
      least = Math.min(least, Math.max(far[a]!, far[b]!, far[c]!));
    if (primitive) {
      if (least > most) most = least;
    } else most = Math.max(most, least);
  }
  return most;
}

/**
 * Mark referenced vertices, keeping the drawing's order and coordinates.
 *
 * A non-indexed drawing uses every vertex. Leave incomplete or invalid
 * triangles to the face calculation to retain the original offset rules.
 *
 * @reference [meshoptimizer](https://github.com/zeux/meshoptimizer/blob/master/src/vfetchoptimizer.cpp)
 * identifies used vertices from the index stream.
 */
function referencedVertices(
  indices: IAutoMovieMesh["indices"],
  count: number,
): Uint8Array | null | undefined {
  if (!Number.isInteger(count) || (indices?.length ?? count) % 3 !== 0)
    return undefined;
  if (indices === null) return null;
  const used = new Uint8Array(count);
  for (const index of indices) {
    if (used[index] === undefined) return undefined;
    used[index] = 1;
  }
  return used;
}

function primitiveOutside(
  shape: IAutoMoviePrimitiveShape,
  scale: IAutoMovieVector3,
  rigidToLink: IAutoMovieRigidTransform,
  place: (point: IAutoMovieVector3) => IAutoMovieVector3,
  solids: readonly IOutsideSolid[],
): number | null {
  const sx: number = Math.abs(scale.x);
  const sy: number = Math.abs(scale.y);
  const sz: number = Math.abs(scale.z);

  if (shape.type === "box" || shape.type === "plane") {
    const hx: number = (shape.width * sx) / 2;
    const hy: number = shape.type === "box" ? (shape.height * sy) / 2 : 0;
    const hz: number = (shape.depth * sz) / 2;
    const corners: readonly IAutoMovieVector3[] =
      shape.type === "plane"
        ? [
            place({ x: -hx, y: 0, z: -hz }),
            place({ x: hx, y: 0, z: -hz }),
            place({ x: hx, y: 0, z: hz }),
            place({ x: -hx, y: 0, z: hz }),
          ]
        : [
            place({ x: -hx, y: -hy, z: -hz }),
            place({ x: hx, y: -hy, z: -hz }),
            place({ x: hx, y: hy, z: -hz }),
            place({ x: -hx, y: hy, z: -hz }),
            place({ x: -hx, y: -hy, z: hz }),
            place({ x: hx, y: -hy, z: hz }),
            place({ x: hx, y: hy, z: hz }),
            place({ x: -hx, y: hy, z: hz }),
          ];
    if (solids.length === 1) {
      const solid: IOutsideSolid = solids[0]!;
      let most: number = 0;
      for (const corner of corners) {
        const d: number = solid.distance(corner);
        if (d > most) most = d;
      }
      return most;
    }
    const faces: readonly number[] = shape.type === "plane" ? PLANE_FACES : BOX_FACES;
    const bound: number | null = unionOutside(
      corners.length,
      faces,
      null,
      (vertex: number): IAutoMovieVector3 => corners[vertex]!,
      solids,
    );
    if (bound !== null) return bound;
    // Primitive readers have always visited each solid's corners together.
    const outside: Float64Array[] = solids.map((solid) =>
      Float64Array.from(corners, (corner) => solid.distance(corner)),
    );
    return faceMaximum(outside, faces, corners.length, true);
  }

  // Exact O(1) containment check against a matching convex solid on the same link.
  for (const entry of solids) {
    if (
      entry.solid !== undefined &&
      enclosedByMatchingSolid(shape, sx, sy, sz, rigidToLink, entry.solid)
    ) {
      return 0;
    }
  }

  // Convex hull of a curved primitive's local AABB encloses the primitive; if all
  // 8 AABB corners lie inside any single convex solid (`distance === 0`), exact
  // outside distance is `0` without tessellating the curved surface.
  const hx: number = shape.radius * sx;
  const hz: number = shape.radius * sz;
  const hy: number =
    shape.type === "sphere"
      ? shape.radius * sy
      : shape.type === "capsule"
        ? (shape.height / 2 + shape.radius) * sy
        : (shape.height / 2) * sy;
  const aabbCorners: readonly IAutoMovieVector3[] = [
    place({ x: -hx, y: -hy, z: -hz }),
    place({ x: hx, y: -hy, z: -hz }),
    place({ x: hx, y: hy, z: -hz }),
    place({ x: -hx, y: hy, z: -hz }),
    place({ x: -hx, y: -hy, z: hz }),
    place({ x: hx, y: -hy, z: hz }),
    place({ x: hx, y: hy, z: hz }),
    place({ x: -hx, y: hy, z: hz }),
  ];
  for (const entry of solids) {
    let inside: boolean = true;
    for (const corner of aabbCorners) {
      if (entry.distance(corner) > 0) {
        inside = false;
        break;
      }
    }
    if (inside) return 0;
  }
  return null;
}

function enclosedByMatchingSolid(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "box" | "plane" }>,
  sx: number,
  sy: number,
  sz: number,
  frame: IAutoMovieRigidTransform,
  solid: IAutoMovieRigSolid,
): boolean {
  if (solid.kind === "terrain" || solid.kind === "mesh") return false;
  const dx: number = frame.position.x - solid.transform.position.x;
  const dy: number = frame.position.y - solid.transform.position.y;
  const dz: number = frame.position.z - solid.transform.position.z;
  if (shape.type === "sphere" && solid.kind === "sphere") {
    const offset: number = hypotBinary64(dx, dy, dz);
    return offset + shape.radius * Math.max(sx, sy, sz) <= solid.radius;
  }
  if (dx !== 0 || dy !== 0 || dz !== 0) return false;
  if (!sameExactRotation(frame.rotation, solid.transform.rotation))
    return false;
  const radial: number = shape.radius * Math.max(sx, sz);
  if (shape.type === "cylinder" && solid.kind === "cylinder") {
    return radial <= solid.radius &&
      (shape.height *
      sy) / 2 <= solid.halfLength;
  }
  if (shape.type === "capsule" && solid.kind === "capsule") {
    return (
      radial <= solid.radius &&
      shape.radius * sy <= solid.radius &&
      (shape.height * sy) / 2 <= solid.halfLength
    );
  }
  if (shape.type === "cone" && solid.kind === "cylinder") {
    return radial <= solid.radius &&
      (shape.height *
      sy) / 2 <= solid.halfLength;
  }
  return false;
}

function sameExactRotation(
  a: IAutoMovieRigidTransform["rotation"],
  b: IAutoMovieRigidTransform["rotation"],
): boolean {
  return (
    (a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w) ||
    (a.x === -b.x && a.y === -b.y && a.z === -b.z && a.w === -b.w)
  );
}

function asRigidFrame(
  frame: Pick<IAutoMovieTransform, "translation" | "rotation">,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
