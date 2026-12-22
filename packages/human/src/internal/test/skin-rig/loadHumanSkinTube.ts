import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { loadHumanCaptureSkin } from "../../../executable/capture/loadHumanCaptureSkin";
import { createHumanParameterExample } from "../people/createHumanParameterExample";

/**
 * Load a named synthetic skin prepared by the capture host.
 *
 * Uses a synthetic person with no specimen constants. The keyed preparation
 * entry rebuilds the synthetic tube outside Chromium.
 */
export async function loadHumanSkinTube(
  revision: string,
  entry: string = "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
): Promise<[number, number]> {
  const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin({
    revision, parameters: createHumanParameterExample(), piecesChord: 1,
  }, { entry });
  return [skin.coordinates.length, 0];
}
