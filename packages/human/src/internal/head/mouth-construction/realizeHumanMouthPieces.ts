import type { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieHumanConstruction,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanMasterLodMouthProfile } from "../../native-body/master-lod/IHumanMasterLodMouthProfile";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPreparationOptions } from "./IHumanMouthPreparationOptions";
import { humanMouthPartChord } from "./humanMouthPartChord";
import { humanMouthParts } from "./humanMouthParts";
import { prepareHumanMouthParts } from "./prepareHumanMouthParts";

/** Realize detached oral parts from the same anatomy as the skin cut. */
export function realizeHumanMouthPieces(
  mouth: IAutoMovieHumanOralAnatomy,
  oral: IHumanMouthConstructionParams,
  profile?: IHumanConstructionProfile,
  lod?: IHumanMasterLodMouthProfile,
): IAutoMovieHumanConstruction.IPiece[] {
  const start: number = profile === undefined ? 0 : performance.now();
  const mouthRealizations:
    | Record<string, AutoMovieGeometryConstruction.IRealizationProfile>
    | undefined = profile === undefined ? undefined : {};
  const mouthOptions: IHumanMouthPreparationOptions | undefined =
    mouthRealizations === undefined
      ? lod
      : {
          ...(lod ?? {}),
          onRealizeProfile: (
            name: string,
            realizeProfile: AutoMovieGeometryConstruction.IRealizationProfile,
          ): void => {
            mouthRealizations[name] = realizeProfile;
          },
        };
  const pieces: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
    mouth,
    humanMouthParts(mouth, oral.partStepMm),
    lod?.chord ?? humanMouthPartChord(oral),
    mouthOptions,
  ).assemble();
  if (profile !== undefined) {
    if (mouthRealizations !== undefined)
      profile.mouthRealizations = mouthRealizations;
    for (const piece of pieces)
      profile.pieces.push({
        owner: piece.name,
        vertices: piece.positions.length / 3,
        triangles: piece.indices.length / 3,
      });
    profile.stages.push({
      stage: "mouthPieces",
      milliseconds: performance.now() - start,
    });
  }
  return pieces;
}
