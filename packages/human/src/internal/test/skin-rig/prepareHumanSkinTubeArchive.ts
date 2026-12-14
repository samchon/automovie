import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../../skeleton/AutoMovieHumanPreparedSkin";
import type { IHumanSkinPreparationSpec } from "../../skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../../skin-rig/archive/digestHumanSkinSpec";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

/**
 * Prepare the synthetic tube skin archive for the cache store's integration
 * scenario. The tube is constant test content rather than a realized
 * specimen, so the spec keys the archive while this entry rebuilds the one
 * input the page's fallback would build: the same tube, frames and face.
 * The store's end-to-end scenario serves the Human package as its
 * production, which installs no esbuild, so this entry runs only when a
 * production adds one; then it keeps the host path bit-identical to the
 * page path instead of preparing the wrong content.
 */
export async function prepareHumanSkinArchive(
  input: unknown,
): Promise<{ identity: string; archive: Uint8Array }> {
  const spec: IHumanSkinPreparationSpec = input as IHumanSkinPreparationSpec;
  const identity: string = digestHumanSkinSpec(spec);
  const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    {
      ...createHumanSkinTubeFace(),
      revision: spec.revision,
      ...(spec.method === undefined ? {} : { method: spec.method }),
      ...(spec.correctives === undefined
        ? {}
        : { correctives: spec.correctives }),
      ...(spec.contact === undefined ? {} : { contact: spec.contact }),
      ...(spec.bodyRig === undefined ? {} : { bodyRig: spec.bodyRig }),
    },
  );
  return {
    identity,
    archive: AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      AutoMovieCoreMath.pow(1024, 3),
    ),
  };
}
