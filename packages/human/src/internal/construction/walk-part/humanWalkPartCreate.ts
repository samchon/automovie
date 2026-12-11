import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanWalkPart,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { humanSiteViewPartCreate } from "../../calibration/site-view-part/humanSiteViewPartCreate";
import { humanWalkPartSource } from "./humanWalkPartSource";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Build and loft the walk.
 *
 * @param input The centres, joints, sites and tip.
 * @returns The part, its loft and the diagnostics.
 */
export function humanWalkPartCreate(
  input: IAutoMovieHumanWalkPart.IInput,
): IAutoMovieHumanSourceRealization {
  const built: IAutoMovieGeometryError.IResult<IAutoMovieHumanWalkPart.ISource> = humanWalkPartSource(
    input,
  );
  return !built.success
    ? {
        part: null,
        loft: null,
        view: null,
        diagnostics: [
          {
            producer: `walk.${input.name}`,
            level: 2,
            contract: "axis",
            detail: humanResultReason(built),
          },
        ],
      }
    : humanSiteViewPartCreate(built.value.input);
}
