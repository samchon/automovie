import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyParameterConstraints } from "../parameter-resolution/humanBodyParameterConstraints";
import type { IHumanMeasureLaw } from "./IHumanMeasureLaw";

/** A tape encloses the calipers of its own section, and a part of an arc is shorter than the arc. */
export const HUMAN_TAPE_LAW: IHumanMeasureLaw<Pick<IAutoMovieHumanParameters, "body">> = {
  fields: [
    "waistCircumference", "waistBreadth", "waistDepth",
    "wristCircumference", "wristSkinBreadth", "wristDepth",
    "crotchLength", "posteriorCrotchLength",
  ].map((key: string): string[] => ["body", "anatomy", key]),
  judge: ({ body }: Pick<IAutoMovieHumanParameters, "body">): string | null => {
    const errors: IAutoMovieHumanError[] = [];
    humanBodyParameterConstraints(body.anatomy, "", errors);
    return errors[0]?.reason ?? null;
  },
};
