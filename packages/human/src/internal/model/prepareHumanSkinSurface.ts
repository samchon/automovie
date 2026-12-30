import type {
  AutoMovieVector3Tuple,
  IAutoMovieCompilerQueryContext,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBoneEnds } from "../body-correctives/humanBoneEnds";
import { readHumanFingerGirths } from "../digit/readHumanFingerGirths";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { buildHumanMouthPieces } from "../head/mouth-construction/buildHumanMouthPieces";
import { HUMAN_SKIN_ASSEMBLY } from "../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { buildHumanSurface } from "../profile-loft/buildHumanSurface";
import { sealHumanMeshLips } from "../profile-loft/face/sealHumanMeshLips";
import { sketchHumanOralLining } from "../profile-loft/face/sketchHumanOralLining";
import { inspectHumanSeal } from "../profile-loft/inspectHumanSeal";
import type { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { registerHumanSurface } from "../skin-rig/registerHumanSurface";
import { humanSkinHolds } from "../skin-weights/humanSkinHolds";
import { admitSkinConstruction } from "./admitSkinConstruction";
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
  {
    readLayout, observe = (_name, run) => run(), purpose = "binding", constructionPhase,
  }: prepareHumanSkinSurface.IRequest = {},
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
  const findings: IAutoMovieConstructionDiagnostic[] = [];
  const dental: IAutoMovieConstructionDiagnostic[] = [];
  // The sketch and the joined contour each comprise several operations.
  // Keep their findings and the innermost failure site on a refused build.
  const phase = (name: string): void => {
    failedAt = ["surface", name.replace(/^human\./u, "")];
    constructionPhase?.(name);
  };
  try {
    const measures: IAutoMovieHumanBodyMeasures = observe("human.surfaceMeasures", () =>
      humanBodyAnatomyPrepare(input.parameters, findings, "measures"));
    const sex: "female" | "male" = measures.sex;
    failedAt = ["parameters", "head"];
    const head: IAutoMovieHumanHeadIdentity = observe("human.surfaceHead", () => humanHeadAnatomyResolve(
      input.parameters,
      measures,
    ));
    failedAt = ["surface", "sketch"];
    const { sketches, face: drawn, features } = observe("human.sketchSkin", () => sketchHumanSkin(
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
      phase,
      findings,
    ));
    // The lining of the mouth fits the person's own teeth and tongue.
    failedAt = ["surface", "face"];
    const face: ReturnType<typeof registerHumanSkinFace> = observe("human.faceStations", () => registerHumanSkinFace(
      drawn,
      joints,
      sex,
      construction.accuracy,
      head.face.mouth.dentition,
      findings,
      features,
    ));
    failedAt = ["surface", "lining"];
    const lining = observe("human.oralLining", () => sketchHumanOralLining(face.mouth, construction.accuracy));
    failedAt = ["surface", "mesh"];
    let clearance: inspectHumanSeal.Measure | undefined;
    const surface = observe("human.buildSurface", () => buildHumanSurface(
      HUMAN_SKIN_ASSEMBLY, { ...sketches, "mouth.sac": lining }, "deferNormals",
      construction.accuracy, phase, (inspect) => { clearance = inspect; }, findings,
    ));
    failedAt = ["surface", "seal"];
    observe("human.sealLips", () => sealHumanMeshLips(
      drawn.mouth, surface.positions, surface.pairedLipMargins ? surface : undefined,
    ));
    failedAt = ["surface", "sealedClearance"];
    findings.push(...observe("human.sealedClearance", () => inspectHumanSeal(surface, clearance)));
    clearance = undefined;
    const tusks = input.parameters.design?.parts?.tusks;
    let preparedMouth: Parameters<typeof registerHumanSurface>[0]["preparedMouth"];
    // The lining always needs the fitted arches. Only tusks can change the
    // shell's clearance, so loose oral meshes otherwise belong to binding.
    if (tusks?.length || purpose === "binding") {
      failedAt = ["surface", "mouth"];
      const pieces = observe("human.mouthPieces", () => buildHumanMouthPieces(face.mouth, construction.accuracy, tusks?.length ? {
        tusks,
        surface: { ...surface, mouth: drawn.mouth },
        notes: dental,
      } : undefined));
      preparedMouth = { pieces, notes: dental };
    }
    failedAt = ["surface", "register"];
    return {
      success: true,
      value: observe("human.registerSurface", () => registerHumanSurface({
        purpose,
        ...(preparedMouth && { preparedMouth }),
        surface: { ...surface, notes: findings },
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
      })),
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    const warnings = prepareHumanSkinSurface.notices("human.skin", [...findings, ...dental]);
    return {
      success: false,
      value: null,
      ...(warnings.length && { warnings }),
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
  /** Carry earlier premises to callers that do not receive the construction itself. */
  export function notices(producer: string, notes: readonly IAutoMovieConstructionDiagnostic[]) {
    return notes.map(({ node, contract, detail }) => ({
      ...humanFinding(producer, "range", ["surface", node], contract, detail),
      severity: "warning" as const,
    }));
  }

  /** Read and observe the work of this construction only. */
  export interface IRequest {
    readonly readLayout?: IHumanHeadLayout.Read;
    readonly observe?: IAutoMovieCompilerQueryContext["observe"];
    /** Record drawing and meshing steps within their enclosing construction intervals. */
    readonly constructionPhase?: (name: string) => void;
    /** A standalone shell retains the lining, pockets, landmarks and findings. */
    readonly purpose?: "surface" | "binding";
  }

  /** Draw the complete physical shell without assembling loose oral pieces for binding. */
  export function shell(input: IMeasures, request?: Omit<IRequest, "purpose">): ReturnType<typeof prepareHumanSkinSurface> {
    // Direct callers have no compiler admission step.
    const errors = admitSkinConstruction({ detail: "draw", accuracy: input.construction.accuracy });
    if (errors.length) return { success: false as const, value: null, errors };
    return prepareHumanSkinSurface(input, undefined, undefined, { ...request, purpose: "surface" });
  }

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
