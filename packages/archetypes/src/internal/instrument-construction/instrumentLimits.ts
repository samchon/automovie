import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BANDS } from "./INSTRUMENT_BANDS";
import type { IAutoMovieModelLimit, IAutoMovieModelBand } from "@automovie/interface";

const lengthLimit: IAutoMovieModelLimit<never> = {
  unit: "m", minimum: 0, open: "minimum", maximum: null, required: true,
  source: "Positive linear dimensions of the authored instrument.",
};

const massLimit: IAutoMovieModelLimit<never> = {
  unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true,
  source: "Positive total mass of the authored instrument.",
};

type Dimension = AutoMovieArchetypeInstrument.Dimension;

interface IInstrumentOption {
  bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;
  limits?: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<never>>>>;
}

export const INSTRUMENT_OPTIONS: Readonly<Record<AutoMovieArchetypeInstrument.Kind, IInstrumentOption>> = {
  uprightPiano: {
    bands: INSTRUMENT_BANDS.uprightPiano,
    limits: {
      width: lengthLimit, height: lengthLimit, depth: lengthLimit, mass: massLimit,
      keyHeight: lengthLimit, octave: lengthLimit, keyLength: lengthLimit,
      blackLength: lengthLimit, dip: lengthLimit, blackRise: lengthLimit,
    },
  },
  guitar: {
    bands: INSTRUMENT_BANDS.guitar,
    limits: {
      bodyLength: lengthLimit, bodyWidth: lengthLimit, bodyDepth: lengthLimit,
      neckThickness: lengthLimit, mass: massLimit,
    },
  },
  violin: { bands: INSTRUMENT_BANDS.violin, limits: { mass: massLimit } },
  sideDrum: { bands: INSTRUMENT_BANDS.sideDrum },
  bugle: {
    bands: INSTRUMENT_BANDS.bugle,
    limits: { length: lengthLimit, bell: lengthLimit, mass: massLimit },
  },
};
