import type {
  IAutoMovieConstructionLoft,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { missGeometry } from "../geometry-result/missGeometry";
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
import { validateMesh } from "../shape-validation/validateMesh";
import { meshSweep } from "../sweep-form/meshSweep";
import { add } from "../vectors/vector3";
import { FormFailure } from "./FormFailure";
import { arcSegments } from "./arcSegments";
import { drawingBudget } from "./drawingBudget";
import { ellipseAxes } from "./ellipseAxes";
import { orderDrawingLoop } from "./orderDrawingLoop";
import { paddedDrawing } from "./paddedDrawing";
import { quarterStep } from "./quarterStep";
import { sectionKnots } from "./sectionKnots";
import { truncateHull } from "./truncateHull";
import { tubeDrawing } from "./tubeDrawing";
import { turnMeridian } from "./turnMeridian";

/** Realize a rigid visual surface without asking the solid compiler for a decomposition. */
export function modelDrawingMesh(
  form: IAutoMovieModelDrawing.IForm,
  hull?: IAutoMoviePhysicalHullFaces.IHull,
  warnings?: IAutoMovieGeometryError[],
): IAutoMovieMesh {
  if (form.type === "group") return groupedMesh(form, warnings);
  try {
    const mesh: IAutoMovieMesh = draw(form, hull, warnings);
    const topology = inspectMeshTopology(mesh);
    if (!topology.triangles || topology.degenerate || topology.nonManifoldEdges)
      throw new RangeError("A drawing needs nondegenerate manifold triangles.");
    if (topology.watertight ? topology.volume <= 0 : form.type !== "mesh")
      throw new RangeError("A solid drawing needs a closed surface facing outwards.");
    // A stated mesh keeps its normals, and a convex hull has flat faces already.
    return form.type === "mesh" || form.type === "bevel" || form.type === "truncate"
      ? mesh
      : creaseMesh(mesh);
  } catch (error) {
    if (error instanceof RangeError) throw error;
    // Construction admission and mesh readers report structural failures as errors.
    if (error instanceof Error) throw new RangeError(error.message);
    throw error;
  }
}

/** Each body is closed by itself, so bodies that touch or overlap need no common surface. */
function groupedMesh(
  { bodies }: IAutoMovieModelDrawing.IGroup,
  warnings?: IAutoMovieGeometryError[],
): IAutoMovieMesh {
  if (!bodies.length) throw new RangeError("A group needs a body.");
  const drawn: Map<IAutoMovieModelDrawing.IForm, IAutoMovieMesh> = new Map();
  let reports: Map<IAutoMovieModelDrawing.IForm, IAutoMovieGeometryError[]> | undefined;
  let vertices: number = 0;
  let indices: number = 0;
  return mergeMeshes(
    bodies.map(
      (
        { form, offset, turn, reach }: IAutoMovieModelDrawing.IBody,
        index: number,
      ): IAutoMovieMesh => {
        let mesh: IAutoMovieMesh | undefined = drawn.get(form);
        if (!mesh) {
          const own: IAutoMovieGeometryError[] = [];
          try {
            mesh = modelDrawingMesh(form, undefined, own);
          } catch (error) {
            throw error instanceof RangeError ? bodyFailure(error, index) : error;
          }
          drawn.set(form, mesh);
          if (own.length) (reports ??= new Map()).set(form, own);
        }
        if (reports && warnings)
          for (const warning of reports.get(form) ?? [])
            warnings.push({ ...warning, path: warning.path.replace("$input", `$input.bodies[${index}].form`) });
        drawingBudget(vertices += mesh.positions.length / 3);
        drawingBudget((indices += mesh.indices?.length ?? 0) / 6);
        if (!offset && !turn && !reach) return mesh;
        const rotation: IAutoMovieQuaternion = turnXYZ(turn ?? {});
        const out: IAutoMovieVector3 = rotateVector(rotation, {
          x: 0,
          y: 0,
          z: 0,
          ...reach,
        });
        return transformMesh(mesh, {
          rotation,
          translation: add({ x: 0, y: 0, z: 0, ...offset }, out),
        });
      },
    ),
  );
}

/** Place the failure of one body of a group at its form, as its warnings are. */
function bodyFailure(error: RangeError, index: number): FormFailure {
  const failure: FormFailure = error instanceof FormFailure ? error : new FormFailure("model.drawing", [
    missGeometry("measurement", error.message, {
      fix: "Correct the dimensions or placement at this model input.",
    }),
  ]);
  return failure.within(`bodies[${index}].form`);
}

function draw(
  form: Exclude<IAutoMovieModelDrawing.IForm, IAutoMovieModelDrawing.IGroup>,
  hull?: IAutoMoviePhysicalHullFaces.IHull,
  warnings?: IAutoMovieGeometryError[],
): IAutoMovieMesh {
  switch (form.type) {
    case "truncate":
      if (!hull) throw new RangeError("Truncation needs a convex cell.");
      // A convex polyhedron has at most 3V - 6 edges, each with two ends.
      drawingBudget(6 * hull.vertices.length);
      return truncateHull(hull, form.share);
    case "loft":
      return loft(form, warnings);
    case "padded":
      return paddedDrawing(form);
    case "tube":
      return tubeDrawing(form);
    case "bevel": {
      const { width, height, depth, inset } = form;
      if (inset <= 0 || 2 * inset >= Math.min(width, height, depth))
        throw new RangeError("Bevel inset must be positive and less than half every side.");
      const hx: number = width / 2;
      const hy: number = height / 2;
      const hz: number = depth / 2;
      const a: number = hx - inset;
      const b: number = hy - inset;
      const c: number = hz - inset;
      const points: IAutoMovieVector3[] = [];
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (const z of [-1, 1]) {
            points.push(
              { x: x * hx, y: y * b, z: z * c },
              { x: x * a, y: y * hy, z: z * c },
              { x: x * a, y: y * b, z: z * hz },
            );
          }
      return buildConvexHull(points);
    }
    case "revolve":
      return turnMeridian(form.profile, form.arc, form.closed);
    case "sweep": {
      const { sweep } = form;
      let rows = sweep.stations.length + (sweep.scale?.length ?? 0);
      for (const point of sweep.spine.points)
        rows += "x" in point ? 1
          : arcSegments(point, ellipseAxes(point)) + Number(Math.abs(point.to - point.from) !== 360);
      let width: number = 0;
      for (const { section, holes = [] } of sweep.stations) {
        let own: number = 0;
        for (const loop of [section, ...holes])
          own += loop.type !== "polygon" ? 1
            : loop.points.reduce((sum, item) => sum + ("x" in item ? 1 : (item.segments ?? 1)), 0);
        width = Math.max(width, own);
      }
      // The stated rows and corners alone, before any of them is divided.
      drawingBudget(rows * width);
      const result = meshSweep({ sweep, shading: "smooth" });
      if (result.warnings && warnings)
        for (const warning of result.warnings)
          warnings.push({ ...warning, path: warning.path.replace("$input.spine", "$input.sweep.spine") });
      if (!result.success)
        throw new FormFailure("model.drawing", result.errors);
      drawingBudget(result.value.positions.length / 3);
      return result.value;
    }
    case "mesh": {
      const { mesh } = form;
      drawingBudget(mesh.positions.length / 3);
      drawingBudget((mesh.indices?.length ?? 0) / 6);
      if (mesh.skin || mesh.targets?.length || mesh.contact)
        throw new RangeError("A drawing must be rigid.");
      for (
        const values of
        [mesh.positions, mesh.normals, mesh.uvs, mesh.colors, mesh.reliefWeights, ...(mesh.moreUvs ?? [])]
      )
        if (values) {
          drawingBudget(values.length / 3);
          for (const value of values) {
            if (Math.abs(value) <= Number.MAX_VALUE) continue;
            throw new RangeError(
              "A mesh needs representable vertex attributes.",
            );
          }
        }
      const violations = new AutoMovieGeometryViolationCollector();
      validateMesh(mesh, "mesh", new Set(), violations);
      const fault = violations.items[0];
      if (fault) throw new RangeError(`${fault.path}: ${fault.expected}`);
      if (mesh.normals) return mesh;
      return { ...mesh, normals: normalsOf(mesh.positions, mesh.indices, []) };
    }
    default:
      throw new RangeError("Unsupported drawing form.");
  }
}

function loft(
  form: IAutoMovieModelDrawing.ILoft,
  warnings?: IAutoMovieGeometryError[],
): IAutoMovieMesh {
  const expanded: IAutoMovieConstructionLoft = expandLoftCurves(form);
  if (expanded.axis.type === "curved") {
    const { knots, step } = expanded.axis;
    const span: number =
      knots.length < 2 ? 0 : knots.at(-1)!.station - knots[0]!.station;
    // An estimate, since the axis may divide its steps further. What it cannot count goes on to
    // the axis, which tells the fault.
    if (step > 0 && span > 0) drawingBudget(knots.length + Math.ceil(span / step));
  }
  // The lines round the walls and the rings each take half, because what they miss adds up.
  const deviation: number = DRAWN_DEVIATION / 2;
  const prepared = prepareLoftForm(expanded, deviation);
  if (!prepared.success)
    throw new FormFailure("model.drawing", prepared.errors);
  if (prepared.warnings) warnings?.push(...prepared.warnings);
  const result = meshSections(prepared.value, deviation);
  if (!result.success) throw new FormFailure("model.drawing", result.errors);
  const { positions, indices } = result.value;
  drawingBudget(positions.length / 3);
  drawingBudget(indices.length / 6);
  return meshOf(positions, indices);
}

/** Expand optional drawing-only section curves into intermediate loft sections before construction. */
function expandLoftCurves(form: IAutoMovieModelDrawing.ILoft): IAutoMovieConstructionLoft {
  drawingBudget(form.loops.length);
  let cells = 0;
  const loops: IAutoMovieConstructionLoft.ILoop[] = form.loops.map((source) => {
    const loop = orderDrawingLoop(source);
    let totalRows: number = loop.sections.length;
    for (let i: number = 0; i < loop.sections.length; ++i) {
      const curve = loop.sections[i]!.curve;
      if (curve === undefined) continue;
      if (i + 1 >= loop.sections.length)
        throw new RangeError("A loft section curve cannot appear on the last section.");
      if (
        !Number.isSafeInteger(curve.segments) ||
        curve.segments < 2 ||
        curve.segments > 0xffffffff
      )
        throw new RangeError("A loft section curve requires at least two whole segments.");
      totalRows += curve.segments - 1;
      drawingBudget(totalRows * totalRows);
    }

    // Charge the station basis and all guide rows before allocating curve knots.
    cells += totalRows * totalRows;
    drawingBudget(cells);
    let rows = totalRows;
    for (const guide of loop.guides ?? []) rows += guide.points.length;
    const sections = loop.sections.map(({ station, outline, curve }) => {
      const copies = rows * (curve?.segments ?? 1);
      const knots = sectionKnots(outline, cells, copies);
      cells += copies * knots.length;
      drawingBudget(cells);
      return { station, outline: knots };
    });
    if (totalRows === sections.length) return { ...loop, sections };

    const outSections: IAutoMovieConstructionLoft.ISection[] = [];
    for (let i: number = 0; i < loop.sections.length; ++i) {
      const secA = sections[i]!;
      const { curve } = loop.sections[i]!;
      outSections.push(secA);
      if (curve === undefined) continue;

      const secB = sections[i + 1]!;
      const hasBow: boolean = "bow" in curve && curve.bow !== undefined;
      const hasQuarter: boolean = "quarter" in curve && curve.quarter !== undefined;
      if (hasBow === hasQuarter)
        throw new RangeError("A loft section curve must state either bow or quarter.");
      if (hasBow) {
        const bow = curve.bow!;
        if (
          !Array.isArray(bow) ||
          bow.length !== 2 ||
          overflowsBinary64(bow[0]) ||
          overflowsBinary64(bow[1])
        )
          throw new RangeError("A loft curve bow must be a finite 2D offset.");
      } else if (curve.quarter !== "start" && curve.quarter !== "end") {
        throw new RangeError('A loft curve quarter must be "start" or "end".');
      }
      if (secA.outline.length !== secB.outline.length)
        throw new RangeError("A loft section curve requires equal knot counts on adjacent sections.");
      for (let k: number = 0; k < secA.outline.length; ++k) {
        const ka = secA.outline[k]!;
        const kb = secB.outline[k]!;
        if (ka.corner !== kb.corner || ka.mark !== kb.mark)
          throw new RangeError("A loft section curve requires matching corners and marks in order.");
      }

      const dStation: number = secB.station - secA.station;
      const segments: number = curve.segments;
      for (let step: number = 1; step < segments; ++step) {
        const t: number = step / segments;
        let stationFrac: number;
        let blend: number;
        let bowU: number = 0;
        let bowV: number = 0;
        if (hasBow) {
          stationFrac = t;
          blend = t;
          const lift: number = 4 * t * (1 - t);
          bowU = lift * curve.bow![0];
          bowV = lift * curve.bow![1];
        } else {
          [stationFrac, blend] = quarterStep(curve.quarter!, t);
        }
        const outline: IAutoMovieConstructionLoft.IKnot[] = secA.outline.map((ka, k) => {
          const kb = secB.outline[k]!;
          return {
            ...ka,
            point: [
              ka.point[0] + blend * (kb.point[0] - ka.point[0]) + bowU,
              ka.point[1] + blend * (kb.point[1] - ka.point[1]) + bowV,
            ] as const,
          };
        });
        outSections.push({
          station: secA.station + stationFrac * dStation,
          outline,
        });
      }
    }
    return { ...loop, sections: outSections };
  });
  return { ...form, loops };
}
