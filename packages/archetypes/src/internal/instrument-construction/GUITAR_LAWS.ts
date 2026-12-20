import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { STRINGED_CONSTRUCTION_JOINT } from "../stringed-instruments/STRINGED_CONSTRUCTION_JOINT";

/**
 * The Martin D-28's neck reach, fingerboard and fingertip-contact dimensions.
 * The neck joint and dimensions follow the cited Martin D-28 measurements in
 * `INSTRUMENT_D28_SOURCE`. The midpoint sequence uses octave spacing, following
 * librosa `cqt_frequencies` in `librosa/core/convert.py` (`af8c839fb1`).
 */
export const GUITAR_LAWS: NonNullable<
  IAutoMovieModelOption<AutoMovieArchetypeInstrument.Dimension>["laws"]
> = {
  guitarNeckReach: {
    type: "octave", length: "scale", step: STRINGED_CONSTRUCTION_JOINT, octave: 12,
  },
  guitarFirstFret: { type: "octave", length: "scale", step: 1, octave: 12 },
  guitarFingerboardLength: {
    operator: "-", left: { dimension: "scale" }, right: { dimension: "guitarNeckReach" },
  },
  guitarFingerboardMidWidth: {
    operator: "+",
    left: { dimension: "nut" },
    right: {
      operator: "*",
      left: {
        operator: "/", left: { dimension: "guitarNeckReach" }, right: { dimension: "scale" },
      },
      right: {
        operator: "/",
        left: { operator: "-", left: { dimension: "saddle" }, right: { dimension: "nut" } },
        right: 2,
      },
    },
  },
  guitarFretStart: { operator: "/", left: { dimension: "guitarFirstFret" }, right: 2 },
  guitarFretSpan: {
    operator: "-", left: { dimension: "scale" }, right: { dimension: "guitarFretStart" },
  },
};
