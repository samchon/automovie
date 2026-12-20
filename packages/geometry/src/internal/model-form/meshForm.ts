import type {
  IAutoMovieMesh, IAutoMovieMeshTopology, IAutoMovieModelOutlinePoint, IAutoMovieModelShape,
  IAutoMovieProfilePoint, IAutoMovieVector3,
} from "@automovie/interface";

import { revolveProfile } from "../form-geometry/revolveProfile";
import { sweepForm } from "../form-geometry/sweepForm";
import { meshOf } from "../mesh-building/meshOf";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";
import { FormFailure } from "./FormFailure";
import { convexForm } from "./convexForm";
import { ellipsePoints } from "./ellipsePoints";

export function meshForm(
  shape: Extract<IAutoMovieModelShape, { type: "sheet" | "sweep" | "mesh" | "revolution" }>,
  physical: boolean,
): IModelForm {
  const budget = { vertices: Math.floor(0xffffffff / 3), indices: 0xffffffff };
  let mesh: IAutoMovieMesh;
  if (shape.type === "mesh") mesh = shape.mesh;
  else if (shape.type === "sheet") {
    const region = triangulateRegion(ring(shape.outline), (shape.holes ?? []).map(ring), "sheet");
    if (!region.success) throw new FormFailure("model.sheet", region.errors);
    const p: number[] = [];
    const uv: number[] = [];
    for (const { x, y } of region.value.points) {
      p.push(x, y, 0);
      uv.push(x, y);
    }
    mesh = meshOf(p, [...region.value.triangles], uv);
  } else {
    const surface = shape.type === "sweep" ? sweepForm(shape, budget) : revolveProfile(shape, budget);
    if (!surface.success) throw new FormFailure("model." + shape.type, surface.errors);
    mesh = surface.value;
  }
  const n: number = mesh.positions.length / 3;
  if (!(Number.isInteger(n) && n >= 3 && (!mesh.normals || mesh.normals.length === 3 * n)
    && (!mesh.uvs || mesh.uvs.length === 2 * n) && (mesh.indices?.length ?? n) % 3 === 0))
    throw new RangeError("Mesh attributes and triangles have incompatible lengths");
  for (const index of mesh.indices ?? [])
    if (!Number.isInteger(index) || index < 0 || index >= n) throw new RangeError("Triangle index outside mesh");
  const welded = weldMeshCorners(mesh, "model form");
  const topology: IAutoMovieMeshTopology = inspectMeshTopology(mesh, welded);
  if (!topology.triangles || topology.degenerate || topology.nonManifoldEdges)
    throw new RangeError("A surface needs nondegenerate manifold triangles");
  const frame = identity();
  if (!physical || shape.type !== "mesh")
    return { geometry: { type: "mesh", mesh }, frame, volume: 0, centroid: frame.translation,
      unit: { x: 0, y: 0, z: 0 }, inertiaRotation: frame.rotation };
  if (!topology.watertight || !(topology.volume > 0))
    throw new RangeError("A physical mesh needs a closed outward shell");
  // A closed two-manifold has exactly one incidence of each directed edge.
  const key = createMeshEdgeKey(welded.identities);
  const directed: Set<number | string> = new Set();
  for (let i: number = 0; i < welded.corners.length; i += 3)
    for (let side: number = 0; side < 3; ++side) {
      const edge = key(welded.corners[i + side]!, welded.corners[i + (side + 1) % 3]!);
      if (directed.has(edge)) throw new RangeError("Inconsistent physical mesh winding");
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
    const triangle: IAutoMovieVector3[] = [i, i + 1, i + 2].map((j: number): IAutoMovieVector3 => points[mesh.indices?.[j] ?? j]!);
    if (!hull.faces.some(({ normal, offset }): boolean => triangle.every(
      (p: IAutoMovieVector3): boolean => Math.abs(normal.x * p.x + normal.y * p.y + normal.z * p.z - offset) <= hull.tolerance,
    ))) throw new RangeError("Decompose the nonconvex shell into verified material cells");
  }
  return { ...form, geometry: { type: "mesh", mesh } };

  function ring(items: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieProfilePoint[] {
    return items.flatMap((p: IAutoMovieModelOutlinePoint): IAutoMovieProfilePoint[] => {
      if ("center" in p) return ellipsePoints(p);
      if ("x" in p) return [p];
      throw new RangeError("Resolve the sheet anchor before triangulation");
    });
  }
}
