import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic, IAutoMovieHumanError, IAutoMovieHumanParameters, IAutoMovieMark,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene, IAutoMovieRenderDrawSubject } from "@automovie/render";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyPrepare } from "../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanCanonicalJointsOf } from "../internal/canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanFingerGirths } from "../internal/digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../internal/head/head-anatomy/humanHeadAnatomyResolve";
import { admitSkinConstruction } from "../internal/model/admitSkinConstruction";
import type { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import { resolveHumanDesign } from "../internal/parameter-resolution/resolveHumanDesign";
import { HUMAN_SKIN_ASSEMBLY } from "../internal/profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../internal/profile-loft/IHumanSkinSketch";
import type { IHumanMouth } from "../internal/profile-loft/face/IHumanMouth";
import { sketchHumanOralLining } from "../internal/profile-loft/face/sketchHumanOralLining";
import { sketchHumanSkin } from "../internal/profile-loft/sketchHumanSkin";
import { HUMAN_SKIN_ACCURACY } from "../internal/skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../internal/skin-rig/registerHumanSkinFace";
import type { IAutoMovieHumanPartFactories } from "../model";
import { F1_PARAMETERS } from "./F1_PARAMETERS";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_SHAPE_REGIONS } from "./capture/HUMAN_SHAPE_REGIONS";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { buildHumanShapeModel } from "./capture/buildHumanShapeModel";
import { describeHumanShape } from "./capture/describeHumanShape";
import { markHumanShape } from "./capture/markHumanShape";
import { meshHumanShape } from "./capture/meshHumanShape";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { reportHumanInspection } from "./capture/reportHumanInspection";
import { selectHumanShape } from "./capture/selectHumanShape";
import { tellHumanSkinStage } from "./capture/tellHumanSkinStage";

type ISketches = Readonly<Record<string, IHumanSkinSketch>>;

interface IDrawing {
  readonly accuracy: number;
  readonly input: readonly IAutoMovieHumanError[];
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  readonly sketches: ISketches;
  readonly mouth: IHumanMouth;
}

/**
 * Draw the selected person's construction in clay, before binding.
 * Supply parameters alone for the default spacing, or parameters and
 * construction.accuracy together to reproduce a model request in metres.
 *
 * `shape` meshes every part. Prefix a region with a cast name, as in
 * `hana.shape.head`, or omit it for F1 or the supplied parameters.
 * These construction meshes have no clothing. For minors inspect the
 * selection by data only and use covered prepared poses for any drawing.
 * `shape.skull.beforeSeat` draws the head before seating it on the neck.
 * `shape.head.slit` cuts the slit, `shape.head.lined` also cuts the oral lining
 * and `shape.head` seals the lips. The mask uses the majority of each
 * triangle's corners, breaking ties by the unmirrored part name.
 *
 * World axes are left, up and forward in metres, so a sketch coordinate is a
 * camera coordinate. `sketch` draws the section control polygons as
 * `<part>/<sketch>` and `sketch/point` their input points as
 * `<part>/<sketch>/<point>`. The poles are `<part>/start` and `<part>/end`.
 * Right occurrences have a `.right` suffix. On a whole figure, `boundary`
 * follows each anatomical join and opening on the final mesh. Its points
 * have the path `<boundary>/<sample>/<physical row>` in `boundary/point`.
 */
export function subjects(
  props?: IAutoMovieHumanParameters | Pick<prepareHumanSkinSurface.IMeasures, "parameters" | "construction"> | null,
  factories?: IAutoMovieHumanPartFactories,
): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const parameters = props && "construction" in props ? props.parameters : props;
  const accuracy = props && "construction" in props ? props.construction.accuracy : HUMAN_SKIN_ACCURACY;
  const errors = admitSkinConstruction({ detail: "draw", accuracy });
  if (errors.length) throw new RangeError(errors[0]!.reason, { cause: errors });
  const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
  function offer(prefix: string, person: IAutoMovieHumanParameters): void {
    for (const [region, selection] of Object.entries(HUMAN_SHAPE_REGIONS)) {
      const id: string = prefix + region;
      if (Object.hasOwn(offered, id)) throw new Error(`Duplicate shape name ${id}.`);
      offered[id] = {
        create: async (): Promise<IAutoMovieRenderDrawScene> => {
          const drawing: IDrawing = sketchPerson(person, selection, accuracy, factories);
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
      offer(`${name}.`, bareHumanParameters(person.parameters));
  }
  return offered;
}

function sketchPerson(
  source: IAutoMovieHumanParameters,
  selection: typeof HUMAN_SHAPE_REGIONS[string],
  accuracy: number,
  factories?: IAutoMovieHumanPartFactories,
): IDrawing {
  const admission = AutoMovieHumanParameters.admit(source, factories);
  if (!admission.value) throw new RangeError("The subject has no body measurements.", { cause: admission });
  const input = admission.success ? [] : [...admission.errors];
  let person = admission.value.parameters;
  if (person.design) person = resolveHumanDesign(person, input, false, factories).parameters;
  for (const { path, reason } of input) console.error(path, reason);
  if (admission.warnings) input.push(...admission.warnings);
  const findings: IAutoMovieConstructionDiagnostic[] = [];
  const body = humanBodyAnatomyPrepare(person, findings, "measures");
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(person, body);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(person, body);
  const { sketches, face, features, notes } = sketchHumanSkin(
    joints, body, head, readHumanFingerGirths(person.extremities), undefined, person.design?.parts, factories,
    accuracy, undefined, undefined, person.extremities?.legs,
  );
  findings.push(...notes);
  let parts: ISketches = selection.beforeSeat ? { ...sketches, head: face.sketches.head! } : sketches;
  if (selection.parts.includes("mouth.sac")) {
    const { mouth } = registerHumanSkinFace(face, joints, body.sex, accuracy,
      head.face.mouth.dentition, findings, features);
    parts = { ...sketches, "mouth.sac": sketchHumanOralLining(mouth, accuracy) };
  }
  for (const { node, contract, detail } of findings) console.error(node, contract, detail);
  return { accuracy, sketches: parts, mouth: face.mouth, input, notes: findings };
}

function drawShape(id: string, selection: typeof HUMAN_SHAPE_REGIONS[string], { accuracy, sketches, mouth, input, notes }: IDrawing): IAutoMovieRenderDrawScene {
  const kept: ReadonlySet<string> = new Set(selection.parts);
  const assembly = selection === HUMAN_SHAPE_REGIONS.shape
    ? HUMAN_SKIN_ASSEMBLY
    : selectHumanShape(HUMAN_SKIN_ASSEMBLY, selection.parts);
  let surface: ReturnType<typeof meshHumanShape>;
  try {
    surface = meshHumanShape(assembly, sketches, mouth, selection.finish, accuracy);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new RangeError(`Cannot mesh ${id} at ${accuracy} m: ${error.message}`, { cause: { error, input, notes } });
  }
  // Only a deliberate regional selection may omit unused drawing notes.
  // A full inspection must expose a disconnected operand, even if the
  // selection itself was not updated when that operand was added.
  const visible = assembly === HUMAN_SKIN_ASSEMBLY ? surface.notes : surface.notes.filter(
    ({ node }) => !Object.hasOwn(sketches, node) || kept.has(node.replace(/\.right$/u, "")),
  );
  for (const { node, contract, detail } of visible) console.error(node, contract, detail);
  const prepareMarks: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> = (asks) => {
    const { marks } = markHumanShape(surface.parts, sketches, asks, surface);
    return (): readonly IAutoMovieMark[] => marks;
  };
  const { count } = markHumanShape(surface.parts, sketches, () => false);
  const label: string = `${count} sketch points, ${describeHumanShape(surface)}, requested accuracy ${accuracy} m`;
  tellHumanSkinStage(id, label);
  const model = AutoMovieGeometryModel.assembleModel(buildHumanShapeModel(id, surface));
  if (!model.value) throw new RangeError(`No part of ${id} could be drawn.`, {
    cause: { model, input, notes: [...notes, ...visible] },
  });
  return reportHumanInspection({
    ...buildExplicitModelScene(model.value),
    markKinds: ["sketch", "sketch/point", ...(surface.boundaries ? ["boundary", "boundary/point"] : [])],
    prepareMarks,
    marks: (seconds) => prepareMarks(() => true)(seconds),
    instants: [{ seconds: 0, label }],
  }, id, input, [...notes, ...visible], [...model.success ? [] : model.errors, ...model.warnings ?? []]);
}


