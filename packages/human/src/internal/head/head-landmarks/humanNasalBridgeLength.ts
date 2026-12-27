import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { shareHumanHeadMean } from "../head-anatomy/shareHumanHeadMean";

/**
 * Length of a person's nose from the nasion to the tip, mm. Where they leave it open it
 * takes the mean share of the nose's height for their sex.
 */
export function humanNasalBridgeLength(
  sex: IAutoMovieHumanBodyMeasures["sex"], { nasalBridgeLength, face }: Pick<IAutoMovieHumanHeadIdentity, "nasalBridgeLength" | "face">,
): number {
  return nasalBridgeLength ??
    shareHumanHeadMean(sex, "nasalBridgeLength", "noseHeight") * face.nose.height;
}
