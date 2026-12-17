import type { IAutoMovieHumanLegGirth } from "@automovie/interface";

import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";
import { HUMAN_LEG_GIRTH_THIGH } from "./HUMAN_LEG_GIRTH_THIGH";
import { HUMAN_LEG_GIRTH_THIGH_SITE } from "./HUMAN_LEG_GIRTH_THIGH_SITE";

/**
 * The thigh tape's station: the person's furrow height when it stands above
 * the next thigh row (the tape's knot must keep the rows' order), else
 * {@link THIGH_SITE} of the thigh.
 *
 * @param input The law's input.
 * @returns The station, mm.
 */
export function humanLegGirthTapeStation(
  input: IAutoMovieHumanLegGirth.IInput,
): number {
  const share: number = humanLegStationsHeightAt(
    input.bones,
    "thigh",
    HUMAN_LEG_GIRTH_THIGH_SITE,
  );
  const next: number = humanLegStationsHeightAt(
    input.bones,
    "thigh",
    HUMAN_LEG_GIRTH_THIGH[1]![0],
  );
  return input.site !== undefined &&
    input.site > next
    ? input.site
    : share;
}
