import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import type { IHumanSkinPreparationSpec } from "../../skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../../skin-rig/archive/digestHumanSkinSpec";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";

/**
 * Prepare the synthetic tube skin archive for the cache store's integration
 * scenario. The tube is constant test content rather than a realized
 * specimen, so the spec keys the archive while this entry rebuilds the one
 * input the page's fallback would build: the same small registered body.
 */
export async function prepareArchive(
  input: unknown,
): Promise<{ identity: string; archive: Uint8Array }> {
  const spec: IHumanSkinPreparationSpec = input as IHumanSkinPreparationSpec;
  const identity: string = digestHumanSkinSpec(spec);
  const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
    revision: spec.revision,
    ...(spec.skeletonId === undefined ? {} : { skeletonId: spec.skeletonId }),
    ...(spec.contact === undefined ? {} : { contact: spec.contact }),
  }));
  return {
    identity,
    archive: AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      HUMAN_SKIN_ARCHIVE_LIMIT,
    ),
  };
}
