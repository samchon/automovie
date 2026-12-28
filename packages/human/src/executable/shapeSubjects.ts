import type {
  IAutoMovieConstructionDiagnostic, IAutoMovieHumanError, IAutoMovieHumanParameters, IAutoMovieMark, IAutoMovieModel, IAutoMovieModelPart,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene, IAutoMovieRenderDrawSubject } from "@automovie/render";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyPrepare } from "../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanCanonicalJointsOf } from "../internal/canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanFingerGirths } from "../internal/digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../internal/head/head-anatomy/humanHeadAnatomyResolve";
import { resolveHumanDesign } from "../internal/parameter-resolution/resolveHumanDesign";
import { HUMAN_SKIN_ASSEMBLY } from "../internal/profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../internal/profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../internal/profile-loft/IHumanSurface";
import { buildHumanSurface } from "../internal/profile-loft/buildHumanSurface";
import type { IHumanMouth } from "../internal/profile-loft/face/IHumanMouth";
import { sketchHumanOralLining } from "../internal/profile-loft/face/sketchHumanOralLining";
import { meshHumanSurface } from "../internal/profile-loft/meshHumanSurface";
import { sketchHumanSkin } from "../internal/profile-loft/sketchHumanSkin";
import { HUMAN_SKIN_ACCURACY } from "../internal/skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../internal/skin-rig/registerHumanSkinFace";
import { smoothSkinNormals } from "../internal/skin-rig/smoothSkinNormals";
import type { IAutoMovieHumanPartFactories } from "../model";
import { F1_PARAMETERS } from "./F1_PARAMETERS";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { HUMAN_CAPTURE_ADULT_AGE } from "./capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_SHAPE_REGIONS } from "./capture/HUMAN_SHAPE_REGIONS";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { describeHumanShape } from "./capture/describeHumanShape";
import { markHumanShape } from "./capture/markHumanShape";
import { ownHumanShapeFace } from "./capture/ownHumanShapeFace";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { selectHumanShape } from "./capture/selectHumanShape";
import { tellHumanSkinStage } from "./capture/tellHumanSkinStage";

type ISketches = Readonly<Record<string, IHumanSkinSketch>>;

interface IDrawing {
  readonly sketches: ISketches;
  readonly mouth: IHumanMouth;
}

/**
 * Draw the selected person's construction in clay, before binding.
 *
 * `shape` meshes every part. Prefix a region with an adult's name, as in
 * `hana.shape.head`, or omit it for F1 or the supplied parameters.
 * `shape.skull.beforeSeat` draws the head before seating it on the neck.
 * `shape.head.slit` cuts the slit, `shape.head.lined` also cuts the oral lining
 * and `shape.head` seals the lips. The mask names each triangle's first corner.
 *
 * World axes are left, up and forward in metres, so a sketch coordinate is a
 * camera coordinate. `sketch` draws the section control polygons as
 * `<part>/<sketch>` and `sketch/point` their input points as
 * `<part>/<sketch>/<point>`. The poles are `<part>/start` and `<part>/end`.
 * Right occurrences have a `.right` suffix.
 */
export function subjects(
  parameters?: IAutoMovieHumanParameters | null,
  factories?: IAutoMovieHumanPartFactories,
): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
  function offer(prefix: string, person: IAutoMovieHumanParameters): void {
    const age = person.body.ageYears;
    if (age !== undefined && !(age >= HUMAN_CAPTURE_ADULT_AGE))
      throw new RangeError("Shape inspection requires an adult.");
    for (const [region, selection] of Object.entries(HUMAN_SHAPE_REGIONS)) {
      const id: string = prefix + region;
      if (Object.hasOwn(offered, id)) throw new Error(`Duplicate shape name ${id}.`);
      offered[id] = {
        create: async (): Promise<IAutoMovieRenderDrawScene> => {
          const drawing: IDrawing = sketchPerson(person, selection, factories);
          return drawShape(id, selection, drawing);
        },
      };
    }
  }
  offer("", parameters ?? F1_PARAMETERS);
  // The capture host supplies null when it has no props.
  if (parameters === undefined || parameters === null) {
    for (const [name, person] of Object.entries(HUMAN_CAPTURE_PEOPLE))
      if (name === person.shape) offer(`${name}.`, person.parameters);
    for (const [name, person] of Object.entries(HUMAN_CAST))
      if ((person.parameters.body.ageYears ?? 0) >= HUMAN_CAPTURE_ADULT_AGE)
        offer(`${name}.`, bareHumanParameters(person.parameters));
  }
  return offered;
}

function sketchPerson(
  source: IAutoMovieHumanParameters,
  selection: typeof HUMAN_SHAPE_REGIONS[string],
  factories?: IAutoMovieHumanPartFactories,
): IDrawing {
  let person: IAutoMovieHumanParameters = source;
  if (source.design) {
    const admission: ReturnType<typeof AutoMovieHumanParameters.admit> = AutoMovieHumanParameters.admit(source, factories);
    const findings: IAutoMovieHumanError[] = admission.success ? [] : [...admission.errors];
    if (!admission.value) throw new RangeError("The subject has no body measurements.");
    person = resolveHumanDesign(admission.value.parameters, findings, false, factories).parameters;
    for (const { path, reason } of findings) console.error(path, reason);
  }
  const findings: IAutoMovieConstructionDiagnostic[] = [];
  const { measures: body } = humanBodyAnatomyPrepare(person, findings);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(person);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(person, body);
  const { sketches, face, features, notes } = sketchHumanSkin(
    joints, body, head, readHumanFingerGirths(person.extremities), undefined, person.design?.parts, factories,
  );
  findings.push(...notes);
  let parts: ISketches = selection.beforeSeat ? { ...sketches, head: face.sketches.head! } : sketches;
  if (selection.parts.includes("mouth.sac")) {
    const { mouth } = registerHumanSkinFace(face, joints, body.sex, HUMAN_SKIN_ACCURACY,
      head.face.mouth.dentition, findings, features);
    parts = { ...sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY) };
  }
  for (const { node, contract, detail } of findings) console.error(node, contract, detail);
  return { sketches: parts, mouth: face.mouth };
}

function drawShape(id: string, selection: typeof HUMAN_SHAPE_REGIONS[string], { sketches, mouth }: IDrawing): IAutoMovieRenderDrawScene {
  const kept: ReadonlySet<string> = new Set(selection.parts);
  const assembly = selection === HUMAN_SHAPE_REGIONS.shape
    ? HUMAN_SKIN_ASSEMBLY
    : selectHumanShape(HUMAN_SKIN_ASSEMBLY, selection.parts);
  // Isolated paired parts have no common outer sheet until they meet their carrier.
  const surface: IHumanSurface = typeof assembly !== "string" && assembly.type === "pair"
    ? meshHumanSurface(assembly, sketches)
    : buildHumanSurface(assembly, sketches);
  for (const { node, contract, detail } of surface.notes)
    if (!Object.hasOwn(sketches, node) || kept.has(node.replace(/\.right$/u, "")))
      console.error(node, contract, detail);
  if (selection.finish) {
    selection.finish(mouth, surface.positions);
    // Average across owner boundaries before splitting the display meshes.
    surface.normals.set(smoothSkinNormals(surface.positions, surface.indices));
  }
  const prepareMarks: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> = (asks) => {
    const { marks } = markHumanShape(surface.parts, sketches, asks);
    return (): readonly IAutoMovieMark[] => marks;
  };
  const { count } = markHumanShape(surface.parts, sketches, () => false);
  const label: string = `${count} sketch points, ${describeHumanShape(surface)}`;
  tellHumanSkinStage(id, label);
  return {
    ...buildExplicitModelScene(modelOf(id, surface)),
    markKinds: ["sketch", "sketch/point"],
    prepareMarks,
    marks: (seconds) => prepareMarks(() => true)(seconds),
    instants: [{ seconds: 0, label }],
  };
}

/** One object per part, which holds the faces whose symmetric majority owner is that part. */
function modelOf(id: string, { positions, normals, indices, owners, parts }: IHumanSurface): IAutoMovieModel {
  const drawn: IAutoMovieModelPart[] = parts.flatMap((name, owner) => {
    const places: Map<number, number> = new Map();
    const own: number[] = [];
    for (let t = 0; t < indices.length; t += 3)
      if (ownHumanShapeFace(owners, indices, parts, t) === owner)
        for (const v of indices.subarray(t, t + 3)) {
          if (!places.has(v)) places.set(v, places.size);
          own.push(places.get(v)!);
        }
    const pick = (source: Float64Array): number[] => [...places.keys()].flatMap((v) => [...source.subarray(3 * v, 3 * v + 3)]);
    return own.length ? [{
      id: name, name: null, material: "clay", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: { positions: pick(positions), normals: pick(normals), uvs: null, indices: own, skin: null } },
    }] : [];
  });
  return {
    id, name: null, origin: "generated", asset: null, body: null, parts: drawn,
    materials: [{
      id: "clay", name: null, baseColor: { r: 0.62, g: 0.58, b: 0.55, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 0.8, emissive: null, baseColorTexture: null,
    }],
  };
}


