import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanFootPartDefine } from "./humanFootPartDefine";

/**
 * Build and loft the foot.
 *
 * @param input The heel, the axis, the length, the poles and the sites.
 * @returns The part, its loft and the diagnostics.
 */
export function humanFootPartCreate(
  input: IAutoMovieHumanFootPart.IInput,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanFootPartDefine(input));
}
