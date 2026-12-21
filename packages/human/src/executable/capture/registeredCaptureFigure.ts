import {
  AutoMovieGeometryConstruction,
  AutoMovieGeometryViewLoft,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionCurve,
  IAutoMovieHumanBodyLaw,
  IAutoMovieMark,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyPrepare } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanParameterRig } from "../../internal/model/humanParameterRig";
import { constructRegisteredHuman } from "../../internal/registered-construction/constructRegisteredHuman";
import { registeredConstructionFindings } from "../../internal/registered-construction/registeredConstructionFindings";
import { registeredHumanSources } from "../../internal/registered-construction/registeredHumanSources";
import { HUMAN_REFERENCE_SAMPLING } from "../../internal/model/HUMAN_REFERENCE_SAMPLING";
import { AutoMovieHumanCaptureFigure } from "./AutoMovieHumanCaptureFigure";
import { sampleHumanConicInput } from "./sampleHumanConicInput";

/** Inspect the neutral charts before skin binding. Never fill gaps from another person. */
export function registeredCaptureFigure(
  admission: AutoMovieHumanParameters.IAdmission,
  inspect: boolean,
  construction: "conic" | "cage" = "conic",
): AutoMovieHumanCaptureFigure.IOutput {
  const { parameters, identity } = admission;
  const rig = humanParameterRig(parameters);
  if (!rig.success) throw new Error("Cannot register capture skeleton.", { cause: rig.errors });
  const { skeleton, bind } = rig.value;
  const input = {
    identity, parameters, skeleton, bind,
    construction: construction === "cage"
      ? { detail: "draw" as const, construction, piecesChord: HUMAN_REFERENCE_SAMPLING.piecesChord }
      : { detail: "draw" as const, ...HUMAN_REFERENCE_SAMPLING },
  };
  if (!inspect) {
    const result = constructRegisteredHuman(input, "human.skin");
    if (!result.success)
      throw new Error("Cannot realize registered capture.", { cause: result.errors });
    const { mesh, options } = result.value;
    return AutoMovieHumanCaptureFigure.fromPieces(
      "human", [{ name: "body", ...mesh }, ...(options.eyePieces ?? [])], [], "right",
    );
  }

  // Inspect the source independently of the joins. A failed join must still
  // fail the surface request, and must not prevent inspecting its inputs.
  const errors = registeredConstructionFindings(input, "human.skin");
  if (errors.length) throw new Error("Incomplete capture inputs.", { cause: errors });
  const source = registeredHumanSources(humanBodyAnatomyPrepare(parameters), skeleton, bind, "human.skin");
  if (!source.success)
    throw new Error("Cannot construct registered sections.", { cause: source.errors });
  const paths: IAutoMovieMark[] = bind.map(({ id, stations }) => ({
    path: `human/bind/${id}`,
    kind: "bind",
    label: "Neutral bind path",
    anchor: "human",
    color: 0x1857bf,
    flagged: false,
    shape: {
      type: "polyline",
      closed: false,
      points: stations.flatMap(({ position: { x, y, z } }) => [z, y, -x]),
    },
  }));
  const sections = sectionMarks(source.value, "human", "right");
  return sectionFigure("human", paths, sections, "right");
}

/** Inspect the authored curves even when a later surface operation fails. */
export function sectionFigure(
  person: string,
  paths: IAutoMovieMark[],
  sections: IAutoMovieMark[],
  lateral: "left" | "right",
): AutoMovieHumanCaptureFigure.IOutput {
  const object = new THREE.Group();
  object.name = person;
  object.rotation.y = -Math.PI / 2;
  if (lateral === "right") object.scale.z = -1;
  const layers = [lines("sections", sections), lines("bind", paths)];
  object.add(...layers);
  object.updateMatrixWorld(true);
  return {
    object,
    marks: [...paths, ...sections],
    dispose() {
      for (const layer of layers) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
    },
  };
}

/** One indexed draw per layer, including the closure of each section. */
function lines(name: string, marks: IAutoMovieMark[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { shape } of marks) {
    if (shape.type !== "polyline" || shape.points.length < 6)
      throw new Error(`Invalid ${name} polyline.`);
    const start = positions.length / 3;
    for (const coordinate of shape.points) positions.push(coordinate);
    const last = positions.length / 3 - 1;
    for (let i = start; i < last; ++i) indices.push(i, i + 1);
    if (shape.closed) indices.push(last, start);
  }
  if (!indices.length) throw new Error(`Missing ${name} paths.`);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const layer = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: marks[0]!.color }));
  layer.name = name;
  return layer;
}

/** Read the admitted station records in place, before trimming or triangulation. */
export function sectionMarks(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  person: string,
  lateral: "left" | "right",
  selected?: ReadonlyMap<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
): IAutoMovieMark[] {
  const curves: IAutoMovieConstructionCurve[] = [];
  // The assembly defers most lofts to realization. Reuse any already
  // admitted for the same part and request the rest once, without joins.
  const prepared = new Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>();
  for (const { part, loft } of body.prepared.rawSources?.values() ?? [])
    if (part && loft) prepared.set(part, loft);
  for (const [part, input] of body.lane.sourceParts) {
    if (selected && !selected.has(input)) continue;
    const loft = selected?.get(input) ?? prepared.get(input) ?? AutoMovieGeometryViewLoft.create(input);
    if (loft.diagnostics.length || !loft.chain)
      throw new Error(`Cannot inspect ${part} sections.`, { cause: loft.diagnostics });
    for (const row of loft.sections) section(part, row);
    for (const row of loft.chains) section(part, row);
  }
  return AutoMovieGeometryConstruction.markConstructionCurves(curves, person);

  function section(
    part: string,
    row: IAutoMovieViewLoft.IStation | IAutoMovieViewLoft.IChainStation,
  ): void {
    const { origin, u, v } = row.frame;
    const points: number[] = [];
    // Source charts face forward/up/left in mm. Reflect only for a rightward local Z axis.
    function emit([a, b]: AutoMovieVector2Tuple): void {
      for (let i = 0; i < 3; ++i)
        points.push((origin[i]! + u[i]! * a + v[i]! * b) / (i === 2 && lateral === "right" ? -1000 : 1000));
    }
    if ("chain" in row)
      for (const arc of row.chain.arcs) sampleHumanConicInput(arc, emit);
    else
      for (let j = 0; j < 48; ++j) {
        const phase = (2 * Math.PI * j) / 48;
        const radius = AutoMovieGeometryViewSection.radius(row.section, phase)[0];
        emit([radius * Math.cos(phase), radius * Math.sin(phase)]);
      }
    curves.push({
      id: `${part}/section/${row.station}`,
      part, kind: "section", closed: true, points, flagged: false,
    });
  }
}
