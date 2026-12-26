import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanBoneEnds } from "../body-correctives/humanBoneEnds";
import { readHumanFingerGirths } from "../digit/readHumanFingerGirths";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { buildHumanMouthPieces } from "../head/mouth-construction/buildHumanMouthPieces";
import { sketchHumanMouthSac } from "../head/mouth-construction/sketchHumanMouthSac";
import { humanMouthAccuracy } from "../head/mouth/humanMouthAccuracy";
import { HUMAN_SKIN_ASSEMBLY } from "../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import { buildHumanSurface } from "../profile-loft/buildHumanSurface";
import { sealHumanLips } from "../profile-loft/face/sealHumanLips";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { registerHumanSurface } from "../skin-rig/registerHumanSurface";
import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

/**
 * Build the neutral body surface that one skin preparation binds and draws.
 *
 * Every part is drawn from the person's measures round the bind stations. What
 * the skin was asked for and does not show stands in its diagnostics.
 */
export function prepareHumanSkinSurface(
  input: IAutoMovieModelProducts.ISkinPreparation,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieResult<IRegisteredHumanConstruction.IPacked, ReturnType<typeof humanFinding>, null> {
  const { bind, skeleton, identity, construction } = input;
  if (!bind?.length) return {
    success: false, value: null,
    errors: [humanFinding("human.skin", "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered.")],
  };
  const unpaired: ReturnType<typeof humanFinding>[] = humanBindFindings(input);
  if (unpaired.length) return { success: false, value: null, errors: unpaired };

  const read: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(
    bind,
    "human.skin",
  );
  if (!read.success) return read;
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = read.value;

  try {
    const anatomyNotes: IAutoMovieConstructionDiagnostic[] = [];
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyPrepare(
      input.parameters,
      anatomyNotes,
    ).measures;
    const sex: "female" | "male" = humanBodyAnatomySexOf(input.parameters);
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(
      input.parameters,
      measures,
    );
    const { sketches, face: drawn, notes } = sketchHumanSkin(
      joints,
      measures,
      head,
      readHumanFingerGirths(input.parameters.extremities),
      undefined,
      input.parameters.design?.parts,
      factories,
      construction.accuracy,
    );
    // The lining of the mouth fits the person's own teeth and tongue.
    const mouth: IAutoMovieConstructionDiagnostic[] = [];
    const face: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(
      drawn,
      joints,
      sex,
      construction.accuracy,
      head.face.mouth.dentition,
      mouth,
    );
    const surface: IHumanSurface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, {
      ...sketches,
      "mouth.sac": turn(sketchHumanMouthSac(face.mouth, humanMouthAccuracy(construction.accuracy))),
    });
    sealHumanLips(drawn.mouth, surface.positions);
    const tusks = input.parameters.design?.parts?.tusks;
    let preparedMouth: Parameters<typeof registerHumanSurface>[0]["preparedMouth"];
    if (tusks?.length) {
      const dental: IAutoMovieConstructionDiagnostic[] = [];
      const pieces = buildHumanMouthPieces(face.mouth, construction.accuracy, {
        tusks, surface: { ...surface, mouth: drawn.mouth }, notes: dental,
      });
      preparedMouth = { pieces, notes: dental };
    }
    return {
      success: true,
      value: registerHumanSurface({
        ...(preparedMouth && { preparedMouth }),
        surface: {
          ...surface,
          notes: [
            ...anatomyNotes,
            ...notes,
            ...mouth,
            ...surface.notes,
          ],
        },
        face,
        skeleton,
        bind,
        sex,
        eyeGlobe: {
          left: resolveHumanEyeGlobe(head.face.eyeGlobe?.left),
          right: resolveHumanEyeGlobe(head.face.eyeGlobe?.right),
        },
        feet: input.parameters.extremities?.feet,
        options: {
          revision: identity,
          ...(input.branches?.length && { branches: input.branches }),
          contact: construction.detail === "contact",
          accuracy: construction.accuracy,
          jaw: head,
          ...(head.face.eyeTurn && { eyeTurn: head.face.eyeTurn }),
          ...(input.parameters.body.jointRanges && { jointRanges: input.parameters.body.jointRanges }),
          boneEnds: humanBoneEnds(measures),
          ...(head.face.gains && { gains: head.face.gains }),
        },
      }),
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.skin",
          "unsupported",
          ["bind"],
          "a bind and measures that form one skin with its openings",
          error.message,
        ),
      ],
    };
  }
}

/** Forward, up and right become left, up and forward. */
function turn(
  { rows, start, end, ...rest }: AutoMovieGeometryLoftAssembly.ISketch,
): AutoMovieGeometryLoftAssembly.ISketch {
  const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    -z,
    y,
    x,
  ];
  return {
    ...rest,
    rows: rows.map((row) => row.map(move)),
    ...(start && { start: move(start) }),
    ...(end && { end: move(end) }),
  };
}
