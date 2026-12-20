import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieHumanHeadEyeMargin } from "../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanFinding } from "../model/humanFinding";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { registerHumanBodyEyes } from "../skin-rig/registerHumanBodyEyes";
import { registerHumanBodyFace } from "../skin-rig/registerHumanBodyFace";
import { registerHumanBodyFrames } from "../skin-rig/registerHumanBodyFrames";
import { registerHumanBodyMesh } from "../skin-rig/registerHumanBodyMesh";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { buildHumanCage } from "./buildHumanCage";
import { humanCageLids } from "./humanCageLids";
import { humanCageLoops } from "./humanCageLoops";
import { prepareHumanCageTable } from "./prepareHumanCageTable";
import { realizeHumanCage } from "./realizeHumanCage";
import { registeredConicMesh } from "./registeredConicMesh";
import { registeredConstructionFindings } from "./registeredConstructionFindings";
import { registeredHumanSources } from "./registeredHumanSources";

export function constructRegisteredHuman(
  input: IAutoMovieModelProducts.ISkinPreparation,
  producer: "human.skin" | "human.encodeSkin",
): IAutoMovieResult<IRegisteredHumanConstruction, ReturnType<typeof humanFinding>, null> {
  const errors: ReturnType<typeof humanFinding>[] = registeredConstructionFindings(input, producer);
  const { bind, skeleton, construction }: IAutoMovieModelProducts.ISkinPreparation = input;
  if (!bind || errors.length) return { success: false, value: null, errors };

  let path: string[] = ["human", "parameters"];
  try {
    const source: ReturnType<typeof registeredHumanSources> = registeredHumanSources(
      humanBodyAnatomyPrepare(input.parameters), skeleton, bind, producer,
    );
    if (!source.success) return source;
    const body: IAutoMovieHumanBodyLaw.IDefinition = source.value;
    // Geometry ignores absent faces and operator-only chord overrides.
    // A registered request must name a source that can consume its budget.
    for (const key of ["grid", "chords"] as const)
      for (const name of Object.keys(construction[key] ?? {}))
        if (!body.lane.sourceParts.has(name) || name === "orbit.left" || name === "orbit.right")
          errors.push(humanFinding(producer, "unsupported", [key, name],
            "a retained loft chart", "The neutral surface has no such sampled source.", name));
    if (errors.length) return { success: false, value: null, errors };

    path = ["construction"];
    const face: ReturnType<typeof registerHumanBodyFace> = registerHumanBodyFace(body.prepared);
    let mesh: IAutoMovieConstructionRealization.IMesh;
    let lids: readonly IAutoMovieHumanEyelid.IColumns[];
    let lidMargins: IPrepareHumanSkinOptions["lidMargins"];
    let loops: Readonly<Record<string, Int32Array>> | undefined;
    if (construction.construction === "cage") {
      lids = humanCageLids(body);
      const cage: ReturnType<typeof buildHumanCage> = buildHumanCage(body, lids, face.mouth);
      const table: ReturnType<typeof prepareHumanCageTable> = prepareHumanCageTable(cage);
      mesh = registerHumanBodyMesh(realizeHumanCage(cage, table, lids));
      lidMargins = cage.lidMargins;
      loops = humanCageLoops(lids, table.stencils.semanticLoops);
    } else {
      const plan: IAutoMovieHumanEyelid.IBodyOpenings = AutoMovieHumanHeadEyeMargin.prepareBody(body);
      lids = plan.openings.lids;
      const result: ReturnType<typeof registeredConicMesh> = registeredConicMesh(body, construction, plan, producer);
      if (!result.success) return result;
      ({ mesh, lidMargins } = result.value);
    }
    path = ["piecesChord"];
    // Bound meridian and parallel chord errors separately in millimetres.
    const eyePieces: ReturnType<typeof registerHumanBodyEyes> = registerHumanBodyEyes(
      lids, "reference", construction.piecesChord * 1000 / 2,
    );
    path = ["bind"];
    const { frames, leftFrames }: ReturnType<typeof registerHumanBodyFrames> =
      registerHumanBodyFrames(body.prepared);
    return {
      success: true,
      value: {
        mesh, frames, skeleton, bind,
        ...(loops && { loops }),
        options: {
          revision: input.identity,
          contact: construction.detail === "contact",
          leftFrames, eyePieces, lidMargins,
          ...face,
          ...(input.jaw && { jaw: input.jaw }),
          diagnostics: [],
        },
      },
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      success: false, value: null,
      errors: [humanFinding(producer, "unsupported", path, "a realizable registered neutral surface", error.message)],
    };
  }
}
