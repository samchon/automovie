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
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { identity } from "../rigid-transforms/transform/identity";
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
      ++dropped;
      tell?.("mesh", `Triangle ${t} has an index outside the mesh, so it is skipped`);
      continue;
    }
    const ax: number = pos[3 * a]!;
    const ay: number = pos[3 * a + 1]!;
    const az: number = pos[3 * a + 2]!;
    const abx: number = pos[3 * b]! - ax;
    const aby: number = pos[3 * b + 1]! - ay;
    const abz: number = pos[3 * b + 2]! - az;
    const acx: number = pos[3 * c]! - ax;
    const acy: number = pos[3 * c + 1]! - ay;
    const acz: number = pos[3 * c + 2]! - az;
    const cx: number = aby * acz - abz * acy;
    const cy: number = abz * acx - abx * acz;
    const cz: number = abx * acy - aby * acx;
    if (a === b || b === c || c === a || (cx === 0 && cy === 0 && cz === 0)) {
      hadDegenerate = true;
      ++dropped;
      tell?.("mesh", `Triangle ${t} is degenerate, so it is skipped`);
      continue;
    }
    keptIndices.push(a, b, c);
    keptOriginals.push(t);
  }
  if (keptIndices.length === 0)
    throw new RangeError(
      hadOutOfRange && !hadDegenerate
        ? "Triangle index outside mesh"
        : "A surface needs triangles with an area",
    );
  if (dropped > 0)
    mesh = { ...mesh, indices: Uint32Array.from(keptIndices) };
  let welded = weldMeshCorners(mesh, "model form");
  let topology: IAutoMovieMeshTopology = inspectMeshTopology(mesh, welded);
  if (topology.degenerate > 0) {
    const badSet: ReadonlySet<number> = new Set(topology.degenerateTriangles);
    const cleanIndices: number[] = [];
    for (let i: number = 0; i < keptOriginals.length; ++i) {
      if (badSet.has(i)) {
        ++dropped;
        tell?.("mesh", `Triangle ${keptOriginals[i]!} is degenerate, so it is skipped`);
        continue;
      }
      cleanIndices.push(keptIndices[3 * i]!, keptIndices[3 * i + 1]!, keptIndices[3 * i + 2]!);
    }
    if (cleanIndices.length === 0)
      throw new RangeError("A surface needs triangles with an area");
    mesh = { ...mesh, indices: Uint32Array.from(cleanIndices) };
    welded = weldMeshCorners(mesh, "model form");
    topology = inspectMeshTopology(mesh, welded);
  }
  if (!topology.triangles)
    throw new RangeError("A surface needs triangles with an area");
  const frame = identity();
  const drawing: IModelForm = {
    geometry: { type: "mesh", mesh },
    frame,
    volume: 0,
    centroid: frame.translation,
    unit: { x: 0, y: 0, z: 0 },
    inertiaRotation: frame.rotation,
  };
  if (dropped > 0 || !solid || shape.type !== "mesh") return drawing;
  const only = (reason: string): IModelForm => {
    solid("mesh", `${reason}, so the mesh is drawn and has no solid`);
    return drawing;
  };
  // Only a volume needs a manifold, which watertight says too. Closed pieces of a drawn surface may touch along an edge or a face.
  if (!topology.watertight || topology.volume <= 0)
    return only("Its triangles are not a closed shell that faces outward");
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
  const form: IModelForm = convexForm(points);
  const hull = form.cell!.hull;
  // Every oriented triangle must lie in one actual supporting plane. Merely
  // finding a hull of all vertices would silently fill a concavity.
  for (let i: number = 0; i < (mesh.indices?.length ?? n); i += 3) {
    const triangle: IAutoMovieVector3[] = [i, i + 1, i + 2].map(
      (j: number): IAutoMovieVector3 => points[mesh.indices?.[j] ?? j]!,
    );
    if (!hull.faces.some(({ normal, offset }): boolean => triangle.every(
      (p: IAutoMovieVector3): boolean => Math.abs(normal.x * p.x + normal.y * p.y + normal.z * p.z - offset) <= hull.tolerance,
    ))) return only("Its shell is not convex, and only convex shells are solids");
  }
  return { ...form, geometry: { type: "mesh", mesh } };
}
