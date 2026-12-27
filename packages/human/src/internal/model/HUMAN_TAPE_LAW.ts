import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyParameterConstraints } from "../parameter-resolution/humanBodyParameterConstraints";
import type { IHumanMeasureLaw } from "./IHumanMeasureLaw";

/** A tape encloses the calipers of its own section, a part of an arc is shorter than the arc, and a height lies below those above it. */
export const HUMAN_TAPE_LAW: IHumanMeasureLaw<Pick<IAutoMovieHumanParameters, "body">> = {
  fields: [
    "waistCircumference", "waistBreadth", "waistDepth",
    "hipCircumference", "hipBreadth", "buttockDepth",
    "wristCircumference", "wristSkinBreadth", "wristDepth",
    "forearmCircumference", "forearmBreadth", "forearmDepth",
    "crotchLength", "posteriorCrotchLength", "chestCircumference", "chestBreadth",
    "stature", "cervicaleHeight", "sideNeckPointHeight", "suprasternaleHeight", "acromialHeight", "axillaHeight",
    "waistHeight", "buttockHeight", "glutealFurrowHeight", "midpatellaHeight", "calfHeight", "inseam",
  ].map((key: string): string[] => ["body", "anatomy", key]),
  judge: ({ body }: Pick<IAutoMovieHumanParameters, "body">): string | null => {
    const errors: IAutoMovieHumanError[] = [];
    humanBodyParameterConstraints(body.anatomy, "", errors);
    return errors[0]?.reason ?? null;
  },
};
