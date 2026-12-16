import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { loadHumanCaptureSkin } from "../../../executable/capture/loadHumanCaptureSkin";
import type { IHumanSkinPreparationSpec } from "../../skin-rig/archive/IHumanSkinPreparationSpec";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";
import { createSyntheticHumanConstructionParams } from "./createSyntheticHumanConstructionParams";

/**
 * Prepare a named synthetic skin through the browser's capture host.
 *
 * Uses a universal synthetic parameter preset with no specimen constants; the
 * keyed preparation entry rebuilds the same synthetic tube outside Chromium
 * when the host can bundle it, and `entry` may be overridden to exercise the
 * browser fallback upload path.
 */
export async function loadHumanSkinTube(
  revision: string,
  entry: string = "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
): Promise<[number, number]> {
  let stages: number = 0;
  const spec: IHumanSkinPreparationSpec = {
    revision,
    specimenDigest: "sha256:" + "1".repeat(64),
    chord: 1,
    piecesChord: 1,
    construction: createSyntheticHumanConstructionParams(),
  };
  const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(spec, {
    entry,
    fallback: (captured: IHumanSkinPreparationSpec) => ({
      mesh: createHumanSkinTubeMesh(),
      frames: createHumanSkinTubeFrames(),
      options: {
        ...createHumanSkinTubeFace(),
        revision: captured.revision,
        onStage: (): void => {
          ++stages;
        },
      },
    }),
  });
  return [skin.coordinates.length, stages];
}
