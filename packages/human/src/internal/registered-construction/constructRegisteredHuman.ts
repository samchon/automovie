import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanHeadEyeMargin } from "../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { finishHumanOrbitalTrim } from "../head/eyelid/finishHumanOrbitalTrim";
import { humanFinding } from "../model/humanFinding";
import { resolveHumanMasterLodGrid } from "../native-body/master-lod/resolveHumanMasterLodGrid";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { registerHumanBodyEyes } from "../skin-rig/registerHumanBodyEyes";
import { registerHumanBodyFace } from "../skin-rig/registerHumanBodyFace";
import { registerHumanBodyFrames } from "../skin-rig/registerHumanBodyFrames";
import { registerHumanBodyMesh } from "../skin-rig/registerHumanBodyMesh";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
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
    const plan: IAutoMovieHumanEyelid.IBodyOpenings = AutoMovieHumanHeadEyeMargin.prepareBody(body);
    // Geometry ignores absent faces and operator-only chord overrides.
    // A registered request must name a source that can consume its budget.
    for (const key of ["grid", "chords"] as const)
      for (const name of Object.keys(construction[key] ?? {}))
        if (!body.lane.sourceParts.has(name) || name === "orbit.left" || name === "orbit.right")
          errors.push(humanFinding(producer, "unsupported", [key, name],
            "a retained loft chart", "The neutral surface has no such sampled source.", name));
    if (errors.length) return { success: false, value: null, errors };
    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map();
    for (const { part, loft } of body.prepared.rawSources?.values() ?? [])
      if (part && loft) lofts.set(part, loft);

    path = ["grid"];
    const grid: ReturnType<typeof resolveHumanMasterLodGrid> | undefined =
      construction.grid && resolveHumanMasterLodGrid(
        construction.grid, "trunk", (_name: string, station: number): number => station, plan.construction.root,
      );
    path = ["construction"];
    const host: IAutoMovieConstructionRealization.IRealization = AutoMovieGeometryConstruction.realize(
      plan.construction, {
        chord: construction.chord,
        ...(construction.chords && { chords: new Map(Object.entries(construction.chords)) }),
        ...(grid && { grid }),
        sources: body.lane.sourceParts,
        lofts,
      },
    );
    for (const { node, contract, detail } of host.diagnostics)
      errors.push(humanFinding(producer, "unsupported", path, contract, detail, node));
    if (errors.length) return { success: false, value: null, errors };

    // Solid cycles reuse physical indices across faces. The lid closure
    // appends to the same rows, sharing the rim and a single pole per lid.
    // Reflect once into forward/up/right without reindexing any chart.
    const lidMargins: Record<string, NonNullable<IPrepareHumanSkinOptions["lidMargins"]>[string]> = {};
    const mesh: IAutoMovieConstructionRealization.IMesh = registerHumanBodyMesh(
      finishHumanOrbitalTrim(host, plan.openings, (owner, anterior, posterior): void => {
        lidMargins[owner] = { anterior, posterior };
      }),
    );
    path = ["piecesChord"];
    // Bound meridian and parallel chord errors separately in millimetres.
    const eyePieces: ReturnType<typeof registerHumanBodyEyes> = registerHumanBodyEyes(
      plan.openings.lids, "reference", construction.piecesChord * 1000 / 2,
    );
    path = ["bind"];
    const { frames, leftFrames }: ReturnType<typeof registerHumanBodyFrames> =
      registerHumanBodyFrames(body.prepared);
    return {
      success: true,
      value: {
        mesh, frames, skeleton, bind,
        options: {
          revision: input.identity,
          contact: construction.detail === "contact",
          leftFrames, eyePieces, lidMargins,
          ...registerHumanBodyFace(body.prepared),
          ...(input.jaw && { jaw: input.jaw }),
          diagnostics: host.diagnostics,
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
