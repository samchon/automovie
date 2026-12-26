import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionView,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { revolveProfile } from "../form-geometry/revolveProfile";
import { buildConvexHull } from "../mesh-building/buildConvexHull";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { meshOf } from "../mesh-building/meshOf";
import { normalsOf } from "../mesh-building/normalsOf";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import { rotateVector, turnXYZ } from "../rotation/quaternion";
import { validateMesh } from "../shape-validation/validateMesh";
import { realizeConstruction } from "../solid-construction/realizeConstruction";
import { meshSweep } from "../sweep-form/meshSweep";
import { add } from "../vectors/vector3";
import { FormFailure } from "./FormFailure";
import { revolveArc } from "./revolveArc";
import { roundSegments } from "./roundSegments";
import { truncateHull } from "./truncateHull";

/** Share the construction grid's work ceiling. Each rectangular cell emits at most six indices. */
const CELLS: number = CREATE_CONSTRUCTION_PROFILE_GRID_CELLS;

function budget(work: number): void {
  if (work <= CELLS && work >= 0) return;
  throw new RangeError(`Drawing work budget exceeded (${work} cells, maximum ${CELLS}).`);
}

/** Realize a rigid visual surface without asking the solid compiler for a decomposition. */
export function modelDrawingMesh(
  form: IAutoMovieModelDrawing.IForm,
  hull?: IAutoMoviePhysicalHullFaces.IHull,
): IAutoMovieMesh {
  if (form.type === "group") return groupedMesh(form);
  try {
    const mesh: IAutoMovieMesh = draw(form, hull);
    const topology = inspectMeshTopology(mesh);
    if (!topology.triangles || topology.degenerate || topology.nonManifoldEdges)
      throw new RangeError("A drawing needs nondegenerate manifold triangles.");
    if (topology.watertight ? topology.volume <= 0 : form.type !== "mesh")
      throw new RangeError("A solid drawing needs a closed surface facing outwards.");
    // A stated mesh keeps its normals, and a convex hull has flat faces already.
    return form.type === "mesh" || form.type === "bevel" || form.type === "truncate" ? mesh : creaseMesh(mesh);
  } catch (error) {
    if (error instanceof RangeError) throw error;
    // Construction admission and mesh readers report structural failures as errors.
    if (error instanceof Error) throw new RangeError(error.message);
    throw error;
  }
}

/** Each body is closed by itself, so bodies that touch or overlap need no common surface. */
function groupedMesh({ bodies }: IAutoMovieModelDrawing.IGroup): IAutoMovieMesh {
  if (!bodies.length) throw new RangeError("A group needs a body.");
  const drawn: Map<IAutoMovieModelDrawing.IForm, IAutoMovieMesh> = new Map();
  let vertices: number = 0;
  let indices: number = 0;
  return mergeMeshes(bodies.map(({ form, offset, turn, reach }: IAutoMovieModelDrawing.IBody): IAutoMovieMesh => {
    let mesh: IAutoMovieMesh | undefined = drawn.get(form);
    if (!mesh) drawn.set(form, (mesh = modelDrawingMesh(form)));
    budget(vertices += mesh.positions.length / 3);
    budget((indices += mesh.indices?.length ?? 0) / 6);
    if (!offset && !turn && !reach) return mesh;
    const rotation: IAutoMovieQuaternion = turnXYZ(turn ?? {});
    const out: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 0, z: 0, ...reach });
    return transformMesh(mesh, { rotation, translation: add({ x: 0, y: 0, z: 0, ...offset }, out) });
  }));
}

function draw(
  form: Exclude<IAutoMovieModelDrawing.IForm, IAutoMovieModelDrawing.IGroup>,
  hull?: IAutoMoviePhysicalHullFaces.IHull,
): IAutoMovieMesh {
  switch (form.type) {
    case "truncate":
      if (!hull) throw new RangeError("Truncation needs a convex cell.");
      // A convex polyhedron has at most 3V - 6 edges, each with two ends.
      budget(6 * hull.vertices.length);
      return truncateHull(hull, form.share);
    case "view": {
      const order: number = form.order ?? 8;
      if (!Number.isSafeInteger(order) || order < 8 || order % 4 !== 0 || form.stations.length < 2)
        throw new RangeError("A view needs two stations and order divisible by four from eight.");
      // Eight bisections can divide each station interval into 256 rows.
      // Check the minimum grid before even reading outlines for automatic sampling.
      const rows: number = 1 + 256 * (form.stations.length - 1);
      budget(order * order + rows * (form.samples ?? order));
      let samples = form.samples;
      if (samples === undefined) {
        let radius: number = 0;
        for (const pair of [form.front, form.side])
          for (const edge of [pair.negative, pair.positive])
            for (const knot of edge.knots) radius = Math.max(radius, Math.abs(knot.value));
        samples = Math.max(order, roundSegments(radius, 360));
        budget(order * order + rows * samples);
      }
      if (!Number.isSafeInteger(samples) || samples < 3)
        throw new RangeError("A view needs at least three samples.");
      return construction({ ...form, order, samples });
    }
    case "loft":
      return construction(form);
    case "bevel": {
      const { width, height, depth, inset } = form;
      if (inset <= 0 || 2 * inset >= Math.min(width, height, depth))
        throw new RangeError("Bevel inset must be positive and less than half every side.");
      const points: IAutoMovieVector3[] = [];
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (const z of [-1, 1]) {
            const a: number = width / 2 - inset;
            const b: number = height / 2 - inset;
            const c: number = depth / 2 - inset;
            points.push(
              { x: x * width / 2, y: y * b, z: z * c },
              { x: x * a, y: y * height / 2, z: z * c },
              { x: x * a, y: y * b, z: z * depth / 2 },
            );
          }
      return buildConvexHull(points);
    }
    case "revolve": {
      budget(form.profile.length);
      if (form.profile.length < 2) throw new RangeError("A meridian needs two points.");
      let radius: number = 0;
      for (const point of form.profile) radius = Math.max(radius, point.x);
      const { arc } = form;
      const segments: number = roundSegments(radius, arc ? arc.to - arc.from : 360);
      budget((form.profile.length + 2) * (segments + 1));
      const profile: IAutoMovieVector2[] = [...form.profile];
      const first = profile[0]!;
      const last = profile.at(-1)!;
      // A meridian that returns to its start bounds a ring, which is open round the axis.
      const ring: boolean = first.x === last.x && first.y === last.y;
      if (!ring) {
        if (first.x !== 0) profile.unshift({ x: 0, y: first.y });
        if (last.x !== 0) profile.push({ x: 0, y: last.y });
      }
      if (arc && arc.to - arc.from < 360)
        return revolveArc(ring ? profile.slice(1) : profile, { ...arc, segments });
      const result = revolveProfile({ profile, segments }, { vertices: CELLS, indices: 6 * CELLS });
      if (!result.success) throw new FormFailure("model.drawing", result.errors);
      return result.value;
    }
    case "sweep": {
      const { sweep } = form;
      const rows: number = sweep.spine.points.length + sweep.stations.length + (sweep.scale?.length ?? 0);
      let width: number = 0;
      for (const { section, holes = [] } of sweep.stations) {
        let own: number = 0;
        for (const loop of [section, ...holes]) own += loop.type === "polygon" ? loop.points.length : 1;
        width = Math.max(width, own);
      }
      // The stated rows and corners alone, before any of them is divided.
      budget(rows * width);
      const result = meshSweep({ sweep, shading: "smooth" });
      if (!result.success) throw new FormFailure("model.drawing", result.errors);
      budget(result.value.positions.length / 3);
      return result.value;
    }
    case "mesh": {
      const { mesh } = form;
      budget(mesh.positions.length / 3);
      budget((mesh.indices?.length ?? 0) / 6);
      if (mesh.skin || mesh.targets?.length || mesh.contact)
        throw new RangeError("A drawing must be rigid.");
      for (const values of [mesh.positions, mesh.normals, mesh.uvs, mesh.colors, mesh.reliefWeights, ...(mesh.moreUvs ?? [])])
        if (values) {
          budget(values.length / 3);
          for (const value of values) {
            if (Math.abs(value) <= Number.MAX_VALUE) continue;
            throw new RangeError("A mesh needs representable vertex attributes.");
          }
        }
      const violations = new AutoMovieGeometryViolationCollector();
      validateMesh(mesh, "mesh", new Set(), violations);
      const fault = violations.items[0];
      if (fault) throw new RangeError(`${fault.path}: ${fault.expected}`);
      if (mesh.normals) return mesh;
      const indices: number[] = mesh.indices ? Array.from(mesh.indices)
        : Array.from({ length: mesh.positions.length / 3 }, (_, i) => i);
      return { ...mesh, normals: normalsOf(mesh.positions, indices, []) };
    }
    default:
      throw new RangeError("Unsupported drawing form.");
  }
}

function construction(form: IAutoMovieConstructionView | IAutoMovieConstructionLoft): IAutoMovieMesh {
  if (form.axis.type === "curved") {
    const { knots, step } = form.axis;
    if (step <= 0 || knots.length < 2) throw new RangeError("A curved axis needs a positive step and two knots.");
    budget(knots.length + Math.ceil((knots.at(-1)!.station - knots[0]!.station) / step));
  }
  if (form.type === "loft") {
    budget(form.loops.length);
    let cells: number = 0;
    for (const loop of form.loops) {
      let rows: number = loop.sections.length;
      budget(rows * rows);
      for (const guide of loop.guides ?? []) rows += guide.points.length;
      let phases: number = 0;
      for (const section of loop.sections) phases += section.outline.length;
      // The station interpolator also prepares one basis spline per section.
      cells += rows * phases + loop.sections.length * loop.sections.length;
      budget(cells);
    }
  }
  const result = realizeConstruction({ name: form.name, root: form }, { chord: DRAWN_DEVIATION });
  if (result.diagnostics.length)
    throw new RangeError(result.diagnostics.map(({ contract, detail }) => `${contract}: ${detail}`).join(" / "));
  closeRims(result.mesh);
  return meshOf(result.mesh.positions, result.mesh.indices);
}

/** Cancel paired wall edges and triangulate each end, including all its holes, in one plane. */
function closeRims({ positions, coordinates, indices }: IAutoMovieConstructionRealization.IMesh): void {
  const count: number = positions.length / 3;
  budget(count);
  budget(indices.length / 6);
  const edges: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[i + k]!;
      const b: number = indices[i + (k + 1) % 3]!;
      if (!edges.delete(b * count + a)) edges.add(a * count + b);
    }
  const planes: Map<number, [number, number][]> = new Map();
  for (const edge of edges) {
    const a: number = Math.floor(edge / count);
    const b: number = edge % count;
    const station: number = coordinates[3 * a + 1]!;
    if (station !== coordinates[3 * b + 1]) throw new RangeError("A construction wall has an open seam.");
    let rim = planes.get(station);
    if (!rim) planes.set(station, (rim = []));
    rim.push([b, a]);
  }
  for (const rim of planes.values()) {
    // Project along the largest area component to keep the end's winding well conditioned.
    const area: number[] = [0, 0, 0];
    const origin: number = 3 * rim[0]![0];
    const value = (i: number, k: number): number => positions[3 * i + k]! - positions[origin + k]!;
    for (const [a, b] of rim)
      for (let k: number = 0; k < 3; ++k) {
        const u: number = (k + 1) % 3;
        const v: number = (k + 2) % 3;
        area[k] = area[k]! + value(a, u) * value(b, v) - value(a, v) * value(b, u);
      }
    const largest: number = Math.max(...area.map(Math.abs));
    if (largest === 0) throw new RangeError("A construction rim encloses no area.");
    const axis: number = area.findIndex((n) => Math.abs(n) === largest);
    const u: number = (axis + 1) % 3;
    const v: number = (axis + 2) % 3;
    const vertices = new Map(rim.map(([a], i) => [a, i]));
    const points: AutoMovieVector2Tuple[] = rim.map(([a]) => [value(a, u), value(a, v)]);
    const cut = triangulatePlanarGraph(points, rim.map(([a, b]) => [vertices.get(a)!, vertices.get(b)!]));
    if (cut.crossing) throw new RangeError("A construction rim crosses itself.");
    // A separate copy gives the planar end a sharp edge against the smooth wall.
    const base: number = positions.length / 3;
    for (const [a] of rim) positions.push(positions[3 * a]!, positions[3 * a + 1]!, positions[3 * a + 2]!);
    for (const [a, b, c] of cut.triangles)
      if (area[axis]! > 0) indices.push(base + a, base + b, base + c);
      else indices.push(base + a, base + c, base + b);
  }
}
