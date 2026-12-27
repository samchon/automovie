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
  for (const index of mesh.indices ?? [])
    if (!Number.isInteger(index) || index < 0 || index >= n)
      throw new RangeError("Triangle index outside mesh");
  const welded = weldMeshCorners(mesh, "model form");
  const topology: IAutoMovieMeshTopology = inspectMeshTopology(mesh, welded);
  if (!topology.triangles || topology.degenerate)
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
  if (!solid || shape.type !== "mesh") return drawing;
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
