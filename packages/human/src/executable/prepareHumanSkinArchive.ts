import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanSkinPreparationStage, IAutoMovieMesh } from "@automovie/interface";
import { types } from "node:util";

import { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import type { IHumanStageKeeper } from "../internal/skin-rig/IHumanStageKeeper";
import type { IHumanSkinSubStageProfile } from "../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IPrepareHumanSkinOptions } from "../internal/skin-rig/IPrepareHumanSkinOptions";
import { prepareRegisteredHumanSkin } from "../internal/skin-rig/prepareRegisteredHumanSkin";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../internal/skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { HUMAN_CONTACT_WORK } from "../internal/self-contact/HUMAN_CONTACT_WORK";
import type { IHumanWorkDivision } from "../internal/self-contact/IHumanWorkDivision";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../internal/skin-rig/archive/encodeHumanSkin";
import { measureHumanWeightSteps } from "./measureHumanWeightSteps";
import { takeHumanProduct } from "./takeHumanProduct";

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
export function prepareArchive(
  input: unknown,
  host?: {
    readonly digest?: (payload: Uint8Array) => Uint8Array;
    readonly divide?: IHumanWorkDivision;
    readonly keep?: IHumanStageKeeper;
    readonly onStage?: (stage: string) => void;
  },
): { identity: string; archive: Uint8Array } {
  const spec: IHumanSkinPreparationSpec = input as IHumanSkinPreparationSpec;
  const { revision, skeletonId, parameters, accuracy, contact, includeCoordinates } = spec;
  const construction: boolean = process.env.AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE === "1";
  const profiled: boolean = construction || process.env.AUTOMOVIE_HUMAN_SKIN_PROFILE === "1";
  const subStages: IHumanSkinSubStageProfile[] = [];
  const start: number = profiled ? performance.now() : 0;
  const observer: Pick<IPrepareHumanSkinOptions, "onStage" | "onSubStage" | "onContactProgress"> = {};
  if (profiled || host?.onStage !== undefined)
    observer.onStage = (stage: IAutoMovieHumanSkinPreparationStage): void => {
      host?.onStage?.(`bind.${stage.stage}`);
      if (profiled) report("bind.stage", { ...stage, elapsed: performance.now() - start });
    };
  if (profiled) {
    observer.onSubStage = (entry: IHumanSkinSubStageProfile): void => { subStages.push(entry); };
    observer.onContactProgress = (part: string): void =>
      report("bind.contact", { part, elapsed: performance.now() - start });
  }
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ brands: types });
  try {
    const preparation = takeHumanProduct("the skin's preparation", compiler.model.product({
      type: "skin", id: revision, detail: contact ? "contact" : "coordinates",
      ...(accuracy !== undefined && { accuracy }),
      human: { type: "human", id: revision, parameters },
    }, { type: "skinPreparation" }));
    const resolved: number = profiled ? performance.now() : 0;
    host?.onStage?.("shape");
    if (profiled) report("bind.shape", { elapsed: resolved - start });
    const input: Parameters<typeof prepareHumanSkinSurface>[0] = preparation;
    const surface = host?.keep
      ? host.keep("surface", prepareHumanSkinSurface, input)
      : prepareHumanSkinSurface(input);
    if (!surface.success)
      throw new Error(JSON.stringify(surface.errors), { cause: surface.errors });
    const constructed: number = profiled ? performance.now() : 0;
    host?.onStage?.("surface");
    if (profiled) report("bind.surface", { elapsed: constructed - start });
    const identity: string = digestHumanSkinSpec(spec);
    const { prepared } = prepareRegisteredHumanSkin({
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
    const bound: number = construction ? performance.now() : 0;
    const archive: Uint8Array = encodeHumanSkin(
      prepared, identity, HUMAN_SKIN_ARCHIVE_LIMIT,
      {
        includeCoordinates,
        ...(host?.digest && { digest: host.digest }),
        ...(observer.onSubStage && { onSubStage: observer.onSubStage }),
      },
    );
    host?.onStage?.("encode");
    if (construction)
      report("construction.profile", {
        resolve: resolved - start, surface: constructed - resolved,
        bind: bound - constructed, encode: performance.now() - bound,
      });
    if (profiled) {
      const mesh: IAutoMovieMesh = prepared.bodyMesh;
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
