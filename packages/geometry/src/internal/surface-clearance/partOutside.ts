import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IOutsideSolid } from "./IOutsideSolid";

const BOX_FACES: readonly number[] = [
  0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1,
  3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
];

const PLANE_FACES: readonly number[] = [0, 1, 2, 0, 2, 3];

const MATCH_TOLERANCE: number = 1e-9;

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
  const outside: readonly Float64Array[] = solids.map(
    (): Float64Array => new Float64Array(count),
  );
  const scratch: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  for (let vertex: number = 0; vertex < count; ++vertex) {
    scratch.x = mesh.positions[3 * vertex]! * scale.x;
    scratch.y = mesh.positions[3 * vertex + 1]! * scale.y;
    scratch.z = mesh.positions[3 * vertex + 2]! * scale.z;
    const point: IAutoMovieVector3 = place(scratch);
    for (const [index, solid] of solids.entries())
      outside[index]![vertex] = solid.distance(point);
  }
  const corners: number = mesh.indices?.length ?? count;
  let most: number = 0;
  for (let first: number = 0; first < corners; first += 3) {
    const a: number = mesh.indices?.[first] ?? first;
    const b: number = mesh.indices?.[first + 1] ?? first + 1;
    const c: number = mesh.indices?.[first + 2] ?? first + 2;
    let least: number = Infinity;
    for (const far of outside)
      least = Math.min(least, Math.max(far[a]!, far[b]!, far[c]!));
    most = Math.max(most, least);
  }
  return most;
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
    const outside: readonly Float64Array[] = solids.map((solid) => {
      const dists: Float64Array = new Float64Array(corners.length);
      for (let i: number = 0; i < corners.length; ++i)
        dists[i] = solid.distance(corners[i]!);
      return dists;
    });
    const faces: readonly number[] =
      shape.type === "plane" ? PLANE_FACES : BOX_FACES;
    let most: number = 0;
    for (let i: number = 0; i < faces.length; i += 3) {
      const a: number = faces[i]!;
      const b: number = faces[i + 1]!;
      const c: number = faces[i + 2]!;
      let least: number = Infinity;
      for (const far of outside)
        least = Math.min(least, Math.max(far[a]!, far[b]!, far[c]!));
      if (least > most) most = least;
    }
    return most;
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
  if (!samePosition(frame.position, solid.transform.position)) return false;
  if (shape.type === "sphere" && solid.kind === "sphere") {
    return shape.radius * Math.max(sx, sy, sz) <= solid.radius + MATCH_TOLERANCE;
  }
  if (!sameRotation(frame.rotation, solid.transform.rotation)) return false;
  const radial: number = shape.radius * Math.max(sx, sz);
  if (shape.type === "cylinder" && solid.kind === "cylinder") {
    return (
      radial <= solid.radius + MATCH_TOLERANCE &&
      (shape.height * sy) / 2 <= solid.halfLength + MATCH_TOLERANCE
    );
  }
  if (shape.type === "capsule" && solid.kind === "capsule") {
    return (
      radial <= solid.radius + MATCH_TOLERANCE &&
      shape.radius * sy <= solid.radius + MATCH_TOLERANCE &&
      (shape.height * sy) / 2 <= solid.halfLength + MATCH_TOLERANCE
    );
  }
  if (shape.type === "cone" && solid.kind === "cylinder") {
    return (
      radial <= solid.radius + MATCH_TOLERANCE &&
      (shape.height * sy) / 2 <= solid.halfLength + MATCH_TOLERANCE
    );
  }
  return false;
}

function samePosition(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= MATCH_TOLERANCE &&
    Math.abs(a.y - b.y) <= MATCH_TOLERANCE &&
    Math.abs(a.z - b.z) <= MATCH_TOLERANCE
  );
}

function sameRotation(
  a: IAutoMovieRigidTransform["rotation"],
  b: IAutoMovieRigidTransform["rotation"],
): boolean {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  return Math.abs(dot) >= 1 - MATCH_TOLERANCE;
}

function asRigidFrame(
  frame: Pick<IAutoMovieTransform, "translation" | "rotation">,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
