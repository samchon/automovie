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
import { HUMAN_SKIN_ASSEMBLY } from "../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { buildHumanSurface } from "../profile-loft/buildHumanSurface";
import { sealHumanMeshLips } from "../profile-loft/face/sealHumanMeshLips";
import { sketchHumanOralLining } from "../profile-loft/face/sketchHumanOralLining";
import type { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { registerHumanSurface } from "../skin-rig/registerHumanSurface";
import { humanSkinHolds } from "../skin-weights/humanSkinHolds";
import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

/**
 * Build the neutral body surface that one skin preparation binds and draws.
 *
 * Every part is drawn from the person's measures round the bind stations. What
 * the skin was asked for and does not show stands in its diagnostics.
 */
export function prepareHumanSkinSurface(
  input: prepareHumanSkinSurface.IMeasures | IAutoMovieModelProducts.ISkinPreparation,
  factories?: IAutoMovieHumanPartFactories,
  readArms?: drawHumanArms.Read,
  readLayout?: IHumanHeadLayout.Read,
): IAutoMovieResult<IRegisteredHumanConstruction.IPacked, ReturnType<typeof humanFinding>, null> {
  const { bind, skeleton, construction } = input;
  if (!bind?.length) return {
    success: false, value: null,
    errors: [humanFinding("human.skin", "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered.")],
  };
  const unpaired: ReturnType<typeof humanFinding>[] = humanBindFindings({
    skeleton,
    bind,
  });
  if (unpaired.length) return { success: false, value: null, errors: unpaired };

  const read: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(
    bind,
    "human.skin",
  );
  if (!read.success) return read;
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = read.value;

  let failedAt: readonly string[] = ["parameters"];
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
    failedAt = ["surface", "sketch"];
    const { sketches, face: drawn, notes, features } = sketchHumanSkin(
      joints,
      measures,
      head,
      readHumanFingerGirths(input.parameters.extremities),
      undefined,
      input.parameters.design?.parts,
      factories,
      construction.accuracy,
      readArms,
      readLayout,
      input.parameters.extremities?.legs,
    );
    // The lining of the mouth fits the person's own teeth and tongue.
    failedAt = ["surface", "face"];
    const mouth: IAutoMovieConstructionDiagnostic[] = [];
    const face: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(
      drawn,
      joints,
      sex,
      construction.accuracy,
      head.face.mouth.dentition,
      mouth,
      features,
    );
    failedAt = ["surface", "mesh"];
    const surface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, {
      ...sketches,
      "mouth.sac": sketchHumanOralLining(face.mouth, construction.accuracy),
    }, "deferNormals");
    sealHumanMeshLips(drawn.mouth, surface.positions);
    const tusks = input.parameters.design?.parts?.tusks;
    let preparedMouth: Parameters<typeof registerHumanSurface>[0]["preparedMouth"];
    if (tusks?.length) {
      failedAt = ["surface", "mouth"];
      const dental: IAutoMovieConstructionDiagnostic[] = [];
      const pieces = buildHumanMouthPieces(face.mouth, construction.accuracy, {
        tusks,
        surface: { ...surface, mouth: drawn.mouth },
        notes: dental,
      });
      preparedMouth = { pieces, notes: dental };
    }
    failedAt = ["surface", "register"];
    return {
      success: true,
      value: registerHumanSurface({
        ...(preparedMouth && { preparedMouth }),
        surface: {
          ...surface,
          notes: [...anatomyNotes, ...notes, ...mouth, ...surface.notes],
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
          ...("identity" in input && prepareHumanSkinSurface.binding(input)),
          accuracy: construction.accuracy,
          jaw: head,
          ...(head.face.eyeTurn && { eyeTurn: head.face.eyeTurn }),
          ...(input.parameters.body.jointRanges && { jointRanges: input.parameters.body.jointRanges }),
          boneEnds: humanBoneEnds(measures),
          holds: humanSkinHolds(measures),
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
          failedAt,
          "a bind and measures that form one skin with its openings",
          error.message,
        ),
      ],
    };
  }
}

export namespace prepareHumanSkinSurface {
  /** All inputs that can change the neutral skin or its findings. */
  export interface IMeasures extends Pick<
    IAutoMovieModelProducts.ISkinPreparation, "parameters" | "skeleton" | "bind"
  > {
    readonly construction: Pick<IAutoMovieModelProducts.ISkinPreparation["construction"], "accuracy">;
  }

  /** Restore the requested binding after the compiler reads the measured surface. */
  export function binding(input: IAutoMovieModelProducts.ISkinPreparation) {
    return {
      revision: input.identity,
      ...(input.branches?.length && { branches: input.branches }),
      contact: input.construction.detail === "contact",
    };
  }
}
