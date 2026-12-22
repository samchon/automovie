import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { loadHumanCaptureSkin } from "../../../executable/capture/loadHumanCaptureSkin";
import type { IHumanSkinPreparationSpec } from "../../skin-rig/archive/IHumanSkinPreparationSpec";
import { createSyntheticHumanConstructionParams } from "./createSyntheticHumanConstructionParams";

/**
 * Load a named synthetic skin prepared by the capture host.
 *
 * Uses a universal synthetic parameter preset with no specimen constants; the
 * keyed preparation entry rebuilds the synthetic tube outside Chromium.
 */
export async function loadHumanSkinTube(
  revision: string,
  entry: string = "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
): Promise<[number, number]> {
  const spec: IHumanSkinPreparationSpec = {
    revision,
    specimenDigest: "sha256:" + "1".repeat(64),
    chord: 1,
    piecesChord: 1,
    construction: createSyntheticHumanConstructionParams(),
  };
  const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(spec, {
    entry,
  });
  return [skin.coordinates.length, 0];
}
