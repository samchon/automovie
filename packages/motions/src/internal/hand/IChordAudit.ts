import type { AutoMovieHumanDigit } from "@automovie/interface";

import { prepare as prepareInstrumentDigitFitsPrepare } from "../instrument-performance/prepare-instrument-digit-fits/prepare";

export interface IChordAudit {
  digits: Parameters<typeof prepareInstrumentDigitFitsPrepare>[2];
  axis: (digit: AutoMovieHumanDigit) => string;
}
