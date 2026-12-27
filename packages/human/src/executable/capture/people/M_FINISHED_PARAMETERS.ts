import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { M_AVERAGE_PARAMETERS } from "../../M_AVERAGE_PARAMETERS";

/**
 * A short-haired adult finish for the male capture subjects.
 *
 * ESTIMATE. The pigmentation lies in the ranges of the skin model. The
 * clothes must still be fitted and checked before a picture is taken.
 * Keep each subject's own head, body and extremities when sharing the finish.
 *
 * @internal
 */
export const M_FINISHED_PARAMETERS: IAutoMovieHumanParameters = {
  ...M_AVERAGE_PARAMETERS,
  pigmentation: { melanin: 0.052, eumelaninShare: 0.74, haemoglobin: 0.01, iris: "hazel" },
  appearance: {
    skin: { oiliness: 0.56, wrinkles: 0.11, flush: 0.45, pores: 0.62 },
    hair: { style: "short", color: "darkBrown", length: 58, curl: "II", hairline: "rectangular" },
    browPair: { left: { color: "darkBrown" }, right: { color: "darkBrown" } },
    lashPair: {
      left: { color: "darkBrown", length: 7.6 },
      right: { color: "darkBrown", length: 7.6 },
    },
    underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
  },
};
