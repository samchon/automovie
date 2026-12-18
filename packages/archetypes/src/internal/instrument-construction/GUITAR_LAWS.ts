import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { STRINGED_CONSTRUCTION_JOINT } from "../stringed-instruments/STRINGED_CONSTRUCTION_JOINT";

/**
 * The Martin D-28's neck reach, fingerboard and fingertip-contact dimensions.
 * The neck joint and dimensions follow the cited Martin D-28 measurements in
 * `INSTRUMENT_D28_SOURCE`. The midpoint sequence uses octave spacing, following
 * librosa `cqt_frequencies` in `librosa/core/convert.py` (`af8c839fb1`).
 */
export const GUITAR_LAWS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeInstrument.Dimension,
      IAutoMovieModelLaw<AutoMovieArchetypeInstrument.Dimension>
    >
  >
> = {
  guitarNeckReach: {
    terms: [
      { factor: 1, powers: { scale: 1 } },
      { factor: -(2 ** (-STRINGED_CONSTRUCTION_JOINT / 12)), powers: { scale: 1 } },
    ],
  },
  guitarFingerboardLength: {
    terms: [
      { factor: 2 ** (-STRINGED_CONSTRUCTION_JOINT / 12), powers: { scale: 1 } },
    ],
  },
  guitarFingerboardMidWidth: {
    terms: [
      { factor: 1, powers: { nut: 1 } },
      { factor: 0.5, powers: { saddle: 1, guitarNeckReach: 1, scale: -1 } },
      { factor: -0.5, powers: { nut: 1, guitarNeckReach: 1, scale: -1 } },
    ],
  },
  guitarFretStart: {
    terms: [
      { factor: 0.5, powers: { scale: 1 } },
      { factor: -0.5 * 2 ** (-1 / 12), powers: { scale: 1 } },
    ],
  },
  guitarFretSpan: {
    terms: [
      { factor: 0.5, powers: { scale: 1 } },
      { factor: 0.5 * 2 ** (-1 / 12), powers: { scale: 1 } },
    ],
  },
};
