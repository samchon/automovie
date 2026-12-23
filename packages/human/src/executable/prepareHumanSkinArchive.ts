import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import { standDrawnHuman } from "../internal/rest-pose/drawn/standDrawnHuman";
import type { IHumanStageKeeper } from "../internal/skin-rig/IHumanStageKeeper";
import type { IHumanSkinSubStageProfile } from "../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IPrepareHumanSkinOptions } from "../internal/skin-rig/IPrepareHumanSkinOptions";
import { bindRegisteredHumanSkin } from "../internal/skin-rig/bindRegisteredHumanSkin";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { HUMAN_CONTACT_WORK } from "../internal/self-contact/HUMAN_CONTACT_WORK";
import type { IHumanWorkDivision } from "../internal/self-contact/IHumanWorkDivision";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../internal/skin-rig/archive/encodeHumanSkin";
import { viewPreparedMesh } from "../internal/skin-rig/archive/viewPreparedMesh";
import { measureHumanWeightSteps } from "./measureHumanWeightSteps";

/**
 * Prepare the realistic skin of one captured person for the local cache host.
 *
 * The compiler resolves the person's shape, skeleton and bind from the spec's
 * parameters. The archive carries the identity of the spec, which the host
 * compares with the page's request before it publishes the bytes.
 *
 * With `AUTOMOVIE_HUMAN_SKIN_PROFILE` at 1 it reports the time of each binding
 * stage and the steepest weight steps. `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE`
 * adds the time of the shape, the surface, the bind and the encoding.
 *
 * @param host The threads of the cache host, for the work that `divided` lists,
 *   and its store of the stages in `prepareHumanSkinArchive.stages.ts`.
 */
export function prepareHumanSkinArchive(
  input: unknown,
  host?: { readonly divide?: IHumanWorkDivision; readonly keep?: IHumanStageKeeper },
): { identity: string; archive: Uint8Array } {
  const spec: IHumanSkinPreparationSpec = input as IHumanSkinPreparationSpec;
  const { revision, skeletonId, parameters, drawn, piecesChord, jaw, contact, includeCoordinates } = spec;
  const location = { file: "prepareHumanSkinArchive.ts", line: 1, column: 1 };
  const construction: boolean = process.env.AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE === "1";
  const profiled: boolean = construction || process.env.AUTOMOVIE_HUMAN_SKIN_PROFILE === "1";
  const subStages: IHumanSkinSubStageProfile[] = [];
  const start: number = performance.now();
  // A bind that never ends still names the part that it entered last.
  const observer: Pick<IPrepareHumanSkinOptions, "onStage" | "onSubStage" | "onContactProgress"> = profiled
    ? {
        onStage: (stage) => report("bind.stage", { ...stage, elapsed: performance.now() - start }),
        onSubStage: (entry) => { subStages.push(entry); },
        onContactProgress: (part) => report("bind.contact", { part, elapsed: performance.now() - start }),
      }
    : {};
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const preparation = compiler.model.product({
      type: "skin", id: revision, location, piecesChord, detail: contact ? "contact" : "coordinates",
      human: { type: "human", id: revision, location, parameters },
    }, { type: "skinPreparation" });
    if (!preparation.success)
      throw new Error(JSON.stringify(preparation.errors), { cause: preparation.errors });
    const resolved: number = performance.now();
    if (profiled) report("bind.shape", { elapsed: resolved - start });
    const stand = drawn ? standDrawnHuman(preparation.value.parameters, "human.skinPreparation") : undefined;
    if (stand && !stand.success)
      throw new Error(JSON.stringify(stand.errors), { cause: stand.errors });
    const input: Parameters<typeof prepareHumanSkinSurface>[0] = {
      ...preparation.value,
      ...(stand && { skeleton: stand.value.skeleton, bind: stand.value.bind }),
      ...(jaw && { jaw }),
    };
    const surface = host?.keep
      ? host.keep("surface", prepareHumanSkinSurface, input)
      : prepareHumanSkinSurface(input);
    if (!surface.success)
      throw new Error(JSON.stringify(surface.errors), { cause: surface.errors });
    const constructed: number = performance.now();
    if (profiled) report("bind.surface", { elapsed: constructed - start });
    const identity: string = digestHumanSkinSpec(spec);
    const { prepared } = bindRegisteredHumanSkin({
      ...surface.value,
      options: {
        ...surface.value.options,
        revision,
        ...(skeletonId && { skeletonId }),
        ...observer,
        ...(host?.divide && { divide: host.divide }),
        ...(host?.keep && { keep: host.keep }),
      },
    }, identity);
    const bound: number = performance.now();
    // The cache host accepts up to one GiB per archive.
    const archive: Uint8Array = encodeHumanSkin(
      prepared, identity, AutoMovieGeometryMath.pow(1024, 3),
      { includeCoordinates, ...(observer.onSubStage && { onSubStage: observer.onSubStage }) },
    );
    if (construction)
      report("construction.profile", {
        resolve: resolved - start, surface: constructed - resolved,
        bind: bound - constructed, encode: performance.now() - bound,
      });
    if (profiled) {
      const mesh: IAutoMovieMesh = viewPreparedMesh(prepared.bodyMesh);
      report("skin.profile", {
        vertices: mesh.positions.length / 3,
        bytes: archive.byteLength,
        stages: prepared.stages,
        subStages,
        weightSteps: mesh.skin ? measureHumanWeightSteps({
          positions: mesh.positions, indices: mesh.indices, skin: mesh.skin,
        }).slice(0, REPORTED_STEPS) : [],
      });
    }
    return { identity, archive };
  } finally {
    compiler.close();
  }
}

/** The work of the preparation that the cache host may divide among its threads. */
export const divided: typeof HUMAN_CONTACT_WORK = HUMAN_CONTACT_WORK;

/** Write one profile to standard error, which the cache host forwards. */
function report(phase: string, profile: object): void {
  console.error("human.skin.stage " + JSON.stringify({ phase, profile }));
}

/** Pairs of joints that the profile lists, enough for every joint of both hands. */
const REPORTED_STEPS: number = 48;
