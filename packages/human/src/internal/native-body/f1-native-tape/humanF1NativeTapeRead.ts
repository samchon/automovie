import type { IAutoMovieHumanF1Engineering } from "@automovie/interface";

import type { AutoMovieHumanF1NativeTape } from "../../../generation/f1/AutoMovieHumanF1NativeTape";
import { HUMAN_F1_NATIVE_TAPE_PARAMS } from "../f1/HUMAN_F1_NATIVE_TAPE_PARAMS";
import type { IHumanNativeTapeParams } from "../native-tape/IHumanNativeTapeParams";
import { readHumanNativeTapes } from "../native-tape/readHumanNativeTapes";

/**
 * Measure F1 native bare-source tapes by delegating to `readHumanNativeTapes`
 * with injectable parameters (defaulting to `HUMAN_F1_NATIVE_TAPE_PARAMS`).
 */
export function humanF1NativeTapeRead(
  parts: AutoMovieHumanF1NativeTape.IReadParts,
  revision: string,
  phases: number,
  report?: (counts: AutoMovieHumanF1NativeTape.IReadReportCounts) => void,
  params: IHumanNativeTapeParams = HUMAN_F1_NATIVE_TAPE_PARAMS,
): IAutoMovieHumanF1Engineering.IReading {
  return readHumanNativeTapes(parts, revision, phases, params, report);
}
