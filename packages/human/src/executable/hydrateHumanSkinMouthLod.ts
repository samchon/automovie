import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanMasterLodMouthProfile } from "../internal/native-body/master-lod/IHumanMasterLodMouthProfile";
import type { IHumanSkinPreparationMouthLod } from "../internal/skin-rig/archive/IHumanSkinPreparationMouthLod";

/**
 * Convert a JSON-serializable `IHumanSkinPreparationMouthLod` into the
 * `Map`-backed `IHumanMasterLodMouthProfile` consumed by
 * `AutoMovieHumanF1.mouthPieces`.
 */
export function hydrateHumanSkinMouthLod(
  lod: IHumanSkinPreparationMouthLod | undefined,
): IHumanMasterLodMouthProfile | undefined {
  if (lod === undefined) return undefined;
  return {
    chord: lod.chord,
    ...(lod.collarColumns === undefined
      ? {}
      : { collarColumns: lod.collarColumns }),
    ...(lod.collarRows === undefined ? {} : { collarRows: lod.collarRows }),
    ...(lod.chords === undefined
      ? {}
      : { chords: new Map<string, number>(Object.entries(lod.chords)) }),
    ...(lod.grid === undefined
      ? {}
      : {
          grid: new Map<string, IAutoMovieConstructionRealization.IFaceGrid>(
            Object.entries(lod.grid),
          ),
        }),
    ...(lod.crownGrid === undefined ? {} : { crownGrid: lod.crownGrid }),
    ...(lod.gumGrid === undefined ? {} : { gumGrid: lod.gumGrid }),
    ...(lod.tongueGrid === undefined ? {} : { tongueGrid: lod.tongueGrid }),
  };
}
