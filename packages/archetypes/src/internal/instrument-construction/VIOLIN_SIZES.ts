import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { INSTRUMENT_BANDS } from "./INSTRUMENT_BANDS";
import { INSTRUMENT_VIOLIN_SIZES_SOURCE } from "./INSTRUMENT_VIOLIN_SIZES_SOURCE";

type Bands = Readonly<
  Partial<Record<AutoMovieArchetypeInstrument.Dimension, IAutoMovieModelBand>>
>;

/** One column of the luthier's table, metres. */
const column = (
  bodyLength: number, upperBout: number, waist: number, lowerBout: number,
  rib: number, neck: number, neckThickness: number, fingerboard: number,
  nutSpacing: number, bridgeSpacing: number, bridgeHeight: number, scale: number,
): Bands => {
  const read = (value: number): IAutoMovieModelBand =>
    AutoMovieArchetypeBand.metres(value, value, INSTRUMENT_VIOLIN_SIZES_SOURCE);
  return {
    bodyLength: read(bodyLength),
    upperBout: read(upperBout),
    waist: read(waist),
    lowerBout: read(lowerBout),
    rib: read(rib),
    neck: read(neck),
    neckThickness: read(neckThickness),
    fingerboard: read(fingerboard),
    nutSpacing: read(nutSpacing),
    bridgeSpacing: read(bridgeSpacing),
    bridgeHeight: read(bridgeHeight),
    scale: read(scale),
  };
};

/** The published measures of each size of violin; the full size is the one sold. */
export const VIOLIN_SIZES: Readonly<Record<AutoMovieArchetypeViolin.Size, Bands>> = {
  "1/4": column(
    0.285,
    0.133,
    0.091,
    0.163,
    0.026,
    0.106,
    0.0155,
    0.02,
    0.013,
    0.026,
    0.03,
    0.267,
  ),
  "1/2": column(
    0.32,
    0.145,
    0.097,
    0.182,
    0.028,
    0.114,
    0.0165,
    0.021,
    0.0135,
    0.028,
    0.03,
    0.287,
  ),
  "3/4": column(
    0.335,
    0.156,
    0.105,
    0.195,
    0.029,
    0.122,
    0.0175,
    0.022,
    0.015,
    0.031,
    0.032,
    0.307,
  ),
  "7/8": column(
    0.345,
    0.162,
    0.109,
    0.2,
    0.0295,
    0.126,
    0.0185,
    0.0235,
    0.0165,
    0.033,
    0.032,
    0.317,
  ),
  "4/4": INSTRUMENT_BANDS.violin,
};
