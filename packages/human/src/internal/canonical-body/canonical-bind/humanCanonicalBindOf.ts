import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanCanonicalBindFromSources } from "./humanCanonicalBindFromSources";

/** Place the stock bind directly from a person's measurements. */
export function humanCanonicalBindOf(
  params: IAutoMovieHumanParameters,
): AutoMovieHumanCanonicalBind.IOutput {
  return humanCanonicalBindFromSources(humanBodyLawPrepareSources(params));
}
