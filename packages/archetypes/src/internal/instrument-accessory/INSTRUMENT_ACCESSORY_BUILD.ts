import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";

/** The build of each accessory whose author states none; all of it is an estimate. */
export const INSTRUMENT_ACCESSORY_BUILD: AutoMovieArchetypeInstrumentAccessory.IBuild =
  {
    saxophoneStrap: {
      hookMouth: 90,
      hookWire: 0.5,
      adjuster: { width: 3, height: 2.5, depth: 1.5 },
    },
    plectrum: {
      outline: [
        { out: 0.05, up: 0.5 },
        { out: 0.16, up: 0.42 },
        { out: 0.4, up: 0 },
        { out: 0.5, up: -0.25 },
        { out: 0.44, up: -0.41 },
        { out: 0.25, up: -0.5 },
      ],
      pick: { up: -0.25, wide: 0.5 },
    },
  };
