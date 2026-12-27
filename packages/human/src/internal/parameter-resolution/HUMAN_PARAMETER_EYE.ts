import type { IAutoMovieHumanEyeAppearance } from "@automovie/interface";

import { HUMAN_PARAMETER_IRIS } from "./HUMAN_PARAMETER_IRIS";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";

/** Either eye takes the same fields, each of which may be left out. */
export const HUMAN_PARAMETER_EYE: IHumanParameterGroup & {
  readonly fields: IHumanParameterLayout<IAutoMovieHumanEyeAppearance>;
  readonly optional: true;
} = {
  type: "group",
  optional: true,
  fields: {
    iris: { ...HUMAN_PARAMETER_IRIS, optional: true },
    fibers: { type: "range", min: 8, max: 1000, integer: true, optional: true },
    contrast: { type: "range", min: 0, max: 1, optional: true },
    ring: { type: "range", min: 0, max: 1, optional: true },
    limbalWidth: { type: "range", min: 0, max: 1, optional: true },
    limbalDarkness: { type: "range", min: 0, max: 1, optional: true },
    vessels: { type: "range", min: 0, max: 400, integer: true, optional: true },
    redness: { type: "range", min: 0, max: 4, optional: true },
    seed: {
      type: "range",
      min: 0,
      max: 0xffffffff,
      integer: true,
      optional: true,
    },
  },
};
