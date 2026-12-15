import { AutoMovieCoreConstruction, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinPreparationStage,
} from "@automovie/interface";

import type { IHumanCaptureSkinFallback } from "./capture/IHumanCaptureSkinFallback";
import type { IHumanConstructionProfile } from "../internal/construction-profile/IHumanConstructionProfile";
import { createHumanConstructionProfile } from "../internal/construction-profile/createHumanConstructionProfile";
import type { IHumanContactWorkerDispatch } from "../internal/self-contact/IHumanContactWorkerDispatch";
import { createHumanContactWorkerDispatch as createContactWorkerDispatchOwner } from "../internal/self-contact/createHumanContactWorkerDispatch";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanPieceTask } from "./IHumanPieceTask";
import { realizeHumanPiece } from "./realizeHumanPiece";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";
import { summarizeHumanConstruction } from "./summarizeHumanConstruction";
import { constructHumanSkinArchiveInputs } from "./constructHumanSkinArchiveInputs";
import { createHumanSkinArchiveHostBindings } from "./createHumanSkinArchiveHostBindings";

/**
 * Prepare one realistic skin archive from its pre-realization spec, for the
 * local cache host's preparation child. The spec carries only root inputs —
 * the specimen's construction parameter preset content, the tessellation
 * chords and the static preparation flags — because the realized mesh,
 * segment frames, mouth anatomy, landmarks and pieces all derive
 * deterministically from them. This entry rebuilds those derived inputs,
 * prepares, encodes and reports the spec content identity, which the host
 * compares with the browser's request before publishing the archive.
 *
 * The cache host accepts up to one GiB per archive.
 */
export async function prepareHumanSkinArchive(
  input: unknown,
  host?: IHumanSkinArchiveHost,
): Promise<{ identity: string; archive: Uint8Array }> {
  const start: number = performance.now();
  function onStage(stage: IAutoMovieHumanSkinPreparationStage): void {
    console.error("human.skin.stage " + JSON.stringify(stage));
  }
  const spec: IHumanSkinPreparationSpec = readSpec(input);
  const identity: string = digestHumanSkinSpec(spec);
  const env: Readonly<Record<string, string | undefined>> | undefined = (
    globalThis as {
      readonly process?: {
        readonly env?: Readonly<Record<string, string | undefined>>;
      };
    }
  ).process?.env;
  const enableConstructionProfile: boolean =
    env?.AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE === "1";
  const enableRealizationProfile: boolean =
    enableConstructionProfile ||
    env?.AUTOMOVIE_HUMAN_REALIZATION_PROFILE === "1";
  const enableSkinProfile: boolean =
    enableConstructionProfile || env?.AUTOMOVIE_HUMAN_SKIN_PROFILE === "1";
  const profile: IHumanConstructionProfile | undefined =
    enableConstructionProfile ? createHumanConstructionProfile() : undefined;
  const realizationProfile:
    | AutoMovieCoreConstruction.IRealizationProfile
    | undefined = enableRealizationProfile
    ? AutoMovieCoreConstruction.createRealizationProfile()
    : undefined;
  const skinSubStages:
    | AutoMovieHumanPreparedSkin.ISubStageProfile[]
    | undefined = enableSkinProfile ? [] : undefined;
  const onSubStage:
    | ((entry: AutoMovieHumanPreparedSkin.ISubStageProfile) => void)
    | undefined =
    skinSubStages === undefined
      ? undefined
      : (entry: AutoMovieHumanPreparedSkin.ISubStageProfile): void => {
          skinSubStages.push(entry);
        };
  const hostBindings: ReturnType<typeof createHumanSkinArchiveHostBindings> =
    createHumanSkinArchiveHostBindings(spec, host, onSubStage, start);
  const phase: (name: string) => void = hostBindings.phase;
  const inputs: IHumanCaptureSkinFallback = constructHumanSkinArchiveInputs(
    spec,
    {
      phase,
      onStage,
      ...(onSubStage === undefined ? {} : { onSubStage }),
      ...(host?.runPieces === undefined ? {} : { runPieces: host.runPieces }),
      ...(host?.runContact === undefined
        ? {}
        : { runContact: host.runContact }),
      ...(profile === undefined ? {} : { profile }),
      ...(realizationProfile === undefined ? {} : { realizationProfile }),
    },
  );
  if (profile !== undefined && realizationProfile !== undefined)
    console.error(
      "human.skin.stage " +
        JSON.stringify({
          phase: "construction.profile",
          profile: {
            ...profile,
            exclusiveBreakdown: summarizeHumanConstruction(profile, realizationProfile),
          },
        }),
    );
  if (realizationProfile !== undefined)
    console.error(
      "human.skin.stage " +
        JSON.stringify({
          phase: "realization.profile",
          profile: realizationProfile,
        }),
    );
  phase("prepare");
  const prepared: IAutoMovieHumanPreparedSkin =
    AutoMovieHumanPreparedSkin.prepare(
      inputs.mesh,
      inputs.frames,
      inputs.options,
    );
  phase("encode");
  const archive: Uint8Array = AutoMovieHumanPreparedSkin.encode(
    prepared,
    identity,
    AutoMovieCoreMath.pow(1024, 3),
    hostBindings.encodeOptions,
  );
  if (skinSubStages !== undefined)
    console.error(
      "human.skin.stage " +
        JSON.stringify({
          phase: "skin.profile",
          profile: { subStages: skinSubStages },
        }),
    );
  return {
    identity,
    archive,
  };
}

/** Companion worker-thread dispatcher attached to `prepareHumanSkinArchive`. */
export namespace prepareHumanSkinArchive {
  /**
   * Create the pure worker-side self-contact dispatcher for `@automovie/host`'s
   * bundled `worker_threads` preparation host. Keeps `@automovie/human` free of
   * `node:` imports while giving worker threads the exact same evaluator the
   * synchronous path uses.
   */
  export function createWorkerDispatch(): IHumanContactWorkerDispatch & {
    realizePiece(task: IHumanPieceTask): IAutoMovieHumanF1.IPiece[];
  } {
    return { ...createContactWorkerDispatchOwner(), realizePiece: realizeHumanPiece };
  }
}

/** Validate the small JSON document the cache host forwards. */
function readSpec(input: unknown): IHumanSkinPreparationSpec {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    throw new Error("the preparation spec is not an object");
  const record: Record<string, unknown> = input as Record<string, unknown>;
  if (typeof record.revision !== "string" || record.revision.length === 0)
    throw new Error("the preparation spec holds no revision");
  for (const key of ["chord", "piecesChord"] as const) {
    const value: unknown = record[key];
    if (typeof value !== "number" || value <= 0)
      throw new Error(`the preparation spec holds no ${key}`);
  }
  if (record.chords !== undefined) {
    if (
      typeof record.chords !== "object" ||
      record.chords === null ||
      Array.isArray(record.chords)
    )
      throw new Error("the preparation spec holds invalid chords");
    for (const [face, value] of Object.entries(
      record.chords as Record<string, unknown>,
    ))
      if (typeof value !== "number" || value <= 0)
        throw new Error(`the preparation spec holds invalid chord for ${face}`);
  }
  if (record.grid !== undefined) {
    if (
      typeof record.grid !== "object" ||
      record.grid === null ||
      Array.isArray(record.grid)
    )
      throw new Error("the preparation spec holds invalid grid");
  }
  if (record.eyeGrid !== undefined) {
    if (
      typeof record.eyeGrid !== "object" ||
      record.eyeGrid === null ||
      Array.isArray(record.eyeGrid)
    )
      throw new Error("the preparation spec holds invalid eyeGrid");
  }
  if (record.mouthLod !== undefined) {
    if (
      typeof record.mouthLod !== "object" ||
      record.mouthLod === null ||
      Array.isArray(record.mouthLod)
    )
      throw new Error("the preparation spec holds invalid mouthLod");
    const mouthRecord: Record<string, unknown> = record.mouthLod as Record<
      string,
      unknown
    >;
    if (typeof mouthRecord.chord !== "number" || mouthRecord.chord <= 0)
      throw new Error("the preparation spec holds invalid mouthLod.chord");
  }
  if (
    record.specimenDigest !== undefined &&
    typeof record.specimenDigest !== "string"
  )
    throw new Error("the preparation spec holds invalid specimenDigest");
  if (
    record.includeCoordinates !== undefined &&
    typeof record.includeCoordinates !== "boolean"
  )
    throw new Error("the preparation spec holds invalid includeCoordinates");
  if (
    typeof record.construction !== "object" ||
    record.construction === null ||
    Array.isArray(record.construction)
  )
    throw new Error("the preparation spec holds no construction parameters");
  return record as unknown as IHumanSkinPreparationSpec;
}
