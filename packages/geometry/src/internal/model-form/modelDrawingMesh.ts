import type {
  IAutoMovieConstructionLoft,
  IAutoMovieConstructionView,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { buildConvexHull } from "../mesh-building/buildConvexHull";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { meshOf } from "../mesh-building/meshOf";
import { normalsOf } from "../mesh-building/normalsOf";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { rotateVector, turnXYZ } from "../rotation/quaternion";
import { meshSections } from "../section-form/meshSections";
import { prepareLoftForm } from "../section-form/prepareLoftForm";
import { prepareViewForm } from "../section-form/prepareViewForm";
import { validateMesh } from "../shape-validation/validateMesh";
import { meshSweep } from "../sweep-form/meshSweep";
import { add } from "../vectors/vector3";
import { FormFailure } from "./FormFailure";
import { drawingBudget } from "./drawingBudget";
import { roundSegments } from "./roundSegments";
import { truncateHull } from "./truncateHull";
import { turnMeridian } from "./turnMeridian";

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
    drawingBudget(vertices += mesh.positions.length / 3);
    drawingBudget((indices += mesh.indices?.length ?? 0) / 6);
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
      drawingBudget(6 * hull.vertices.length);
      return truncateHull(hull, form.share);
    case "view": {
      const order: number = form.order ?? 8;
      if (!Number.isSafeInteger(order) || order < 8 || order % 4 !== 0 || form.stations.length < 2)
        throw new RangeError("A view needs two stations and order divisible by four from eight.");
      // Eight bisections can divide each station interval into 256 rows.
      // Check the minimum grid before even reading outlines for automatic sampling.
      const rows: number = 1 + 256 * (form.stations.length - 1);
      drawingBudget(order * order + rows * (form.samples ?? order));
      let samples = form.samples;
      if (samples === undefined) {
        let radius: number = 0;
        for (const pair of [form.front, form.side])
          for (const edge of [pair.negative, pair.positive])
            for (const knot of edge.knots) radius = Math.max(radius, Math.abs(knot.value));
        samples = Math.max(order, roundSegments(radius, 360));
        drawingBudget(order * order + rows * samples);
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
    case "revolve":
      return turnMeridian(form.profile, form.arc);
    case "sweep": {
      const { sweep } = form;
      const rows: number = sweep.spine.points.length + sweep.stations.length + (sweep.scale?.length ?? 0);
      let width: number = 0;
      for (const { section, holes = [] } of sweep.stations) {
        let own: number = 0;
        for (const loop of [section, ...holes])
          own += loop.type !== "polygon" ? 1
            : loop.points.reduce((sum, item) => sum + ("center" in item ? item.segments ?? 1 : 1), 0);
        width = Math.max(width, own);
      }
      // The stated rows and corners alone, before any of them is divided.
      drawingBudget(rows * width);
      const result = meshSweep({ sweep, shading: "smooth" });
      if (!result.success) throw new FormFailure("model.drawing", result.errors);
      drawingBudget(result.value.positions.length / 3);
      return result.value;
    }
    case "mesh": {
      const { mesh } = form;
      drawingBudget(mesh.positions.length / 3);
      drawingBudget((mesh.indices?.length ?? 0) / 6);
      if (mesh.skin || mesh.targets?.length || mesh.contact)
        throw new RangeError("A drawing must be rigid.");
      for (const values of [mesh.positions, mesh.normals, mesh.uvs, mesh.colors, mesh.reliefWeights, ...(mesh.moreUvs ?? [])])
        if (values) {
          drawingBudget(values.length / 3);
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
    drawingBudget(knots.length + Math.ceil((knots.at(-1)!.station - knots[0]!.station) / step));
  }
  if (form.type === "loft") {
    drawingBudget(form.loops.length);
    let cells: number = 0;
    for (const loop of form.loops) {
      let rows: number = loop.sections.length;
      drawingBudget(rows * rows);
      for (const guide of loop.guides ?? []) rows += guide.points.length;
      let phases: number = 0;
      for (const section of loop.sections) phases += section.outline.length;
      // The station interpolator also prepares one basis spline per section.
      cells += rows * phases + loop.sections.length * loop.sections.length;
      drawingBudget(cells);
    }
  }
  // The lines round the walls and the rings each take half, because what they miss adds up.
  const deviation: number = DRAWN_DEVIATION / 2;
  const prepared = form.type === "loft" ? prepareLoftForm(form, deviation) : prepareViewForm(form);
  if (!prepared.success) throw new FormFailure("model.drawing", prepared.errors);
  const result = meshSections(prepared.value, deviation);
  if (!result.success) throw new FormFailure("model.drawing", result.errors);
  const { positions, indices } = result.value;
  drawingBudget(positions.length / 3);
  drawingBudget(indices.length / 6);
  return meshOf(positions, indices);
}
