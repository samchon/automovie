import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanToePartDefine } from "./humanToePartDefine";

/**
 * Build the actual toe source and production AST in its observation frame.
 */
export function humanToePartCreate(
  input: IAutoMovieHumanToePart.IInput,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanToePartDefine(input));
}
