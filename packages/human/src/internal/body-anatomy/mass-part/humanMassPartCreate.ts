import type {
  IAutoMovieHumanMassPart,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanMassPartDefine } from "./humanMassPartDefine";

/**
 * Build the mass.
 *
 * @param input The host, the centre, the footprint, the amplitude and the
 *   profile.
 * @returns The part, its loft and the diagnostics; a degenerate host normal
 *   or a malformed profile gives none.
 */
export function humanMassPartCreate(
  input: IAutoMovieHumanMassPart.IInput,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanMassPartDefine(input));
}
