import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
  IAutoMovieModelShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { revolveProfile } from "../form-geometry/revolveProfile";
import { meshOf } from "../mesh-building/meshOf";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { weldDistance } from "../mesh-topology/weldDistance";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { identity } from "../rigid-transforms/transform/identity";
import { hasTriangleArea } from "../triangle-geometry/hasTriangleArea";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { outlinePoints } from "./outlinePoints";

/**
 * The form of a surface given by its triangles, its outline or its profile.
 *
 * @param solid Tells why a mesh that should be a solid is only drawn. Absent, the form is
 *   a drawing.
 * @param tell Hears of a sheet whose outline crosses itself or a hole, which is then drawn in
 *   its parts.
 */
export function meshForm(
  shape: Extract<IAutoMovieModelShape, { type: "sheet" | "mesh" | "revolution" }>,
  solid?: (field: string, reason: string) => void,
  tell?: (field: string, reason: string) => void,
  moments: boolean = true,
): IModelForm {
  const budget = { vertices: Math.floor(0xffffffff / 3), indices: 0xffffffff };
  let mesh: IAutoMovieMesh;
  if (shape.type === "mesh") mesh = shape.mesh;
  else if (shape.type === "sheet") {
    const region = triangulatePlanarParts(
      outlinePoints(shape.outline),
      (shape.holes ?? []).map(outlinePoints),
      "sheet",
    );
    if (!region.success) {
      if (!region.value.length)
        throw new FormFailure("model.sheet", region.errors);
      const { path, reason } = region.errors[0]!;
      tell?.(path.includes("holes") ? "holes" : "outline", reason);
    }
    const p: number[] = [];
    const uv: number[] = [];
    const faces: number[] = [];
    for (const { points, triangles } of region.value) {
      const base: number = p.length / 3;
      for (const { x, y } of points) {
        p.push(x, y, 0);
        uv.push(x, y);
      }
      for (const corner of triangles) faces.push(base + corner);
    }
    mesh = meshOf(p, faces, uv);
  } else {
    const surface = revolveProfile(shape, budget);
    if (!surface.success)
      throw new FormFailure("model." + shape.type, surface.errors);
    mesh = surface.value;
  }
  const n: number = mesh.positions.length / 3;
  if (!(Number.isInteger(n) && n >= 3 && (!mesh.normals ||
    mesh.normals.length === 3 * n)
    && (!mesh.uvs ||
      mesh.uvs.length === 2 * n) && (mesh.indices?.length ??
      n) % 3 === 0))
    throw new RangeError("Mesh attributes and triangles have incompatible lengths");
  const triCount: number = (mesh.indices?.length ?? n) / 3;
  const keptIndices: number[] = [];
  const keptOriginals: number[] = [];
  let dropped: number = 0;
  let hadOutOfRange: boolean = false;
  let hadDegenerate: boolean = false;
  const pos = mesh.positions;
  let separated: boolean = (!solid || shape.type !== "mesh") &&
    mesh.physicalVertices === undefined;
  let span: number = 0;
  if (separated) {
    let reach: number = 0;
    for (let i: number = 0; i < pos.length; ++i)
      reach = Math.max(reach, Math.abs(pos[i]!));
    // Retain the exact signed volume check wherever its direct sum could overflow.
    separated = !moments || 12 * reach * reach * reach * triCount < Infinity;
    // Two points welded to one representative differ by at most two
    // weld distances on each axis. Double that bound to cover subtraction
    // rounding, including a subnormal distance.
    span = 4 * weldDistance(reach);
  }
  // Share each triangle's coordinates between its area and weld checks.
  const corners: number[] = separated ? new Array<number>(9) : [];
  function drop(t: number): void {
    if (dropped++ !== 0) return;
    for (let i: number = 0; i < 3 * t; ++i)
      keptIndices.push(mesh.indices?.[i] ?? i);
    for (let i: number = 0; i < t; ++i) keptOriginals.push(i);
  }
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = mesh.indices ? mesh.indices[3 * t]! : 3 * t;
    const b: number = mesh.indices ? mesh.indices[3 * t + 1]! : 3 * t + 1;
    const c: number = mesh.indices ? mesh.indices[3 * t + 2]! : 3 * t + 2;
    if (
      !Number.isInteger(a) || a < 0 || a >= n ||
      !Number.isInteger(b) || b < 0 || b >= n ||
      !Number.isInteger(c) || c < 0 || c >= n
    ) {
      hadOutOfRange = true;
      drop(t);
      tell?.("mesh", `Triangle ${t} has an index outside the mesh, so it is skipped`);
      continue;
    }
    const repeated = a === b || b === c || c === a;
    if (separated && !repeated)
      for (let axis = 0; axis < 3; ++axis) {
        corners[axis] = pos[3 * a + axis]!;
        corners[3 + axis] = pos[3 * b + axis]!;
        corners[6 + axis] = pos[3 * c + axis]!;
      }
    if (repeated || !(separated ? hasTriangleArea(corners, 0) : hasTriangleArea(pos, 3 * a, 3 * b, 3 * c))) {
      hadDegenerate = true;
      drop(t);
      tell?.("mesh", `Triangle ${t} is degenerate, so it is skipped`);
      continue;
    }
    if (separated) separated = apart(0, 1) && apart(0, 2) && apart(1, 2);
    if (dropped > 0) {
      keptIndices.push(a, b, c);
      keptOriginals.push(t);
    }
  }
  if (triCount === dropped)
    throw new RangeError(
      hadOutOfRange && !hadDegenerate
        ? "Triangle index outside mesh"
        : "A surface needs triangles with an area",
    );
  if (dropped > 0)
    mesh = { ...mesh, indices: Uint32Array.from(keptIndices) };
  if (separated && dropped === 0) return drawingOf(mesh);
  let welded = weldMeshCorners(mesh, "model form");
  let topology: IAutoMovieMeshTopology | undefined = moments
    ? inspectMeshTopology(mesh, welded)
    : undefined;
  const degenerateCount: number = topology
    ? topology.degenerate
    : welded.degenerate.length;
  if (degenerateCount > 0) {
    const badSet: ReadonlySet<number> = new Set(
      topology ? topology.degenerateTriangles : welded.degenerate,
    );
    const totalTriangles: number = topology
      ? topology.triangles
      : welded.indices.length / 3;
    const cleanIndices: number[] = [];
    for (let i: number = 0; i < totalTriangles; ++i) {
      if (badSet.has(i)) {
        ++dropped;
        tell?.("mesh", `Triangle ${keptOriginals[i] ?? i} is degenerate, so it is skipped`);
        continue;
      }
      cleanIndices.push(welded.indices[3 * i]!, welded.indices[3 * i + 1]!, welded.indices[3 * i + 2]!);
    }
    if (cleanIndices.length === 0)
      throw new RangeError("A surface needs triangles with an area");
    mesh = { ...mesh, indices: Uint32Array.from(cleanIndices) };
    welded = weldMeshCorners(mesh, "model form");
    if (moments) topology = inspectMeshTopology(mesh, welded);
  }
  const survivingTriangles: number = topology
    ? topology.triangles
    : welded.indices.length / 3;
  if (!survivingTriangles)
    throw new RangeError("A surface needs triangles with an area");
  const drawing: IModelForm = drawingOf(mesh);
  if (dropped > 0 || !solid || shape.type !== "mesh") return drawing;
  const only = (reason: string): IModelForm => {
    solid("mesh", `${reason}, so the mesh is drawn and has no solid`);
    return drawing;
  };
  // Only a volume needs a manifold, which watertight says too. Closed pieces of a drawn surface may touch along an edge or a face.
  if (topology !== undefined) {
    if (!topology.watertight || topology.volume <= 0)
      return only("Its triangles are not a closed shell that faces outward");
  } else {
    const edgeKey = createMeshEdgeKey(welded.identities);
    const undirected: Map<number | string, number> = new Map();
    for (let i: number = 0; i < welded.corners.length; i += 3) {
      const c0: number = welded.corners[i]!;
      if (c0 < 0) continue;
      const c1: number = welded.corners[i + 1]!;
      const c2: number = welded.corners[i + 2]!;
      for (const [u, v] of [[c0, c1], [c1, c2], [c2, c0]] as const) {
        const edge = u < v ? edgeKey(u, v) : edgeKey(v, u);
        undirected.set(edge, (undirected.get(edge) ?? 0) + 1);
      }
    }
    if (undirected.size === 0)
      return only("Its triangles are not a closed shell that faces outward");
    for (const count of undirected.values())
      if (count !== 2)
        return only("Its triangles are not a closed shell that faces outward");
  }
  // A closed two-manifold has exactly one incidence of each directed edge.
  const key = createMeshEdgeKey(welded.identities);
  const directed: Set<number | string> = new Set();
  for (let i: number = 0; i < welded.corners.length; i += 3)
    for (let side: number = 0; side < 3; ++side) {
      const edge = key(
        welded.corners[i + side]!,
        welded.corners[i + (side + 1) % 3]!,
      );
      if (directed.has(edge))
        return only("The winding of its triangles is not the same all over");
      directed.add(edge);
    }
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < mesh.positions.length; i += 3)
    points.push({ x: mesh.positions[i]!, y: mesh.positions[i + 1]!, z: mesh.positions[i + 2]! });
  const form: IModelForm = convexForm(points, moments);
  const hull = form.cell!.hull;
  const hullFaces = hull.faces;
  const hullTol: number = hull.tolerance;
  const facesByVertex: Map<IAutoMovieVector3, number[]> = new Map();
  for (let f: number = 0; f < hullFaces.length; ++f) {
    const loop = hullFaces[f]!.loop;
    for (let k: number = 0; k < loop.length; ++k) {
      const corner: IAutoMovieVector3 = loop[k]!;
      let list: number[] | undefined = facesByVertex.get(corner);
      if (list === undefined) {
        list = [];
        facesByVertex.set(corner, list);
      }
      list.push(f);
    }
  }
  let inward: boolean = false;
  const onHullFace = (
    faceIndex: number,
    p0: IAutoMovieVector3,
    p1: IAutoMovieVector3,
    p2: IAutoMovieVector3,
  ): boolean => {
    const { normal, offset } = hullFaces[faceIndex]!;
    if (
      Math.abs(normal.x * p0.x + normal.y * p0.y + normal.z * p0.z - offset) > hullTol ||
      Math.abs(normal.x * p1.x + normal.y * p1.y + normal.z * p1.z - offset) > hullTol ||
      Math.abs(normal.x * p2.x + normal.y * p2.y + normal.z * p2.z - offset) > hullTol
    )
      return false;
    if (!moments) {
      const ax: number = p1.x - p0.x;
      const ay: number = p1.y - p0.y;
      const az: number = p1.z - p0.z;
      const bx: number = p2.x - p0.x;
      const by: number = p2.y - p0.y;
      const bz: number = p2.z - p0.z;
      if (
        (ay * bz - az * by) * normal.x +
        (az * bx - ax * bz) * normal.y +
        (ax * by - ay * bx) * normal.z <= 0
      )
        inward = true;
    }
    return true;
  };
  // Every oriented triangle must lie in one actual supporting plane. Merely
  // finding a hull of all vertices would silently fill a concavity.
  const indexCount: number = mesh.indices?.length ?? n;
  for (let i: number = 0; i < indexCount; i += 3) {
    const p0: IAutoMovieVector3 = points[mesh.indices?.[i] ?? i]!;
    const p1: IAutoMovieVector3 = points[mesh.indices?.[i + 1] ?? i + 1]!;
    const p2: IAutoMovieVector3 = points[mesh.indices?.[i + 2] ?? i + 2]!;
    let matched: boolean = false;
    const f0: number[] | undefined = facesByVertex.get(p0);
    if (f0 !== undefined) {
      for (let k: number = 0; k < f0.length; ++k) {
        if (onHullFace(f0[k]!, p0, p1, p2)) {
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      const f1: number[] | undefined = facesByVertex.get(p1);
      if (f1 !== undefined) {
        for (let k: number = 0; k < f1.length; ++k) {
          if (onHullFace(f1[k]!, p0, p1, p2)) {
            matched = true;
            break;
          }
        }
      }
    }
    if (!matched) {
      const f2: number[] | undefined = facesByVertex.get(p2);
      if (f2 !== undefined) {
        for (let k: number = 0; k < f2.length; ++k) {
          if (onHullFace(f2[k]!, p0, p1, p2)) {
            matched = true;
            break;
          }
        }
      }
    }
    if (!matched) {
      for (let f: number = 0; f < hullFaces.length; ++f) {
        if (onHullFace(f, p0, p1, p2)) {
          matched = true;
          break;
        }
      }
    }
    if (!matched)
      return only("Its shell is not convex, and only convex shells are solids");
  }
  if (inward)
    return only("Its triangles are not a closed shell that faces outward");
  return { ...form, geometry: { type: "mesh", mesh } };

  function apart(i: number, j: number): boolean {
    return Math.abs(corners[3 * i]! - corners[3 * j]!) > span ||
      Math.abs(corners[3 * i + 1]! - corners[3 * j + 1]!) > span ||
      Math.abs(corners[3 * i + 2]! - corners[3 * j + 2]!) > span;
  }
}

function drawingOf(mesh: IAutoMovieMesh): IModelForm {
  const frame = identity();
  return {
    geometry: { type: "mesh", mesh },
    frame,
    volume: 0,
    centroid: frame.translation,
    unit: { x: 0, y: 0, z: 0 },
    inertiaRotation: frame.rotation,
  };
}
