import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";

/** One layout of each accessory. The sizes are estimates that an author can state over. */
export const INSTRUMENT_ACCESSORY_REFERENCE: Readonly<{
  guitarStrap: Readonly<
    Record<AutoMovieArchetypeInstrumentAccessory.GuitarStrapDimension, number>
  >;
  saxophoneStrap: Readonly<
    Record<
      AutoMovieArchetypeInstrumentAccessory.SaxophoneStrapDimension,
      number
    >
  >;
  plectrum: Readonly<
    Record<AutoMovieArchetypeInstrumentAccessory.PlectrumDimension, number>
  >;
}> = {
  guitarStrap: {
    span: 0.5,
    drop: 0.45,
    width: 0.05,
    thickness: 0.003,
    mass: 0.12,
  },
  saxophoneStrap: {
    neckWidth: 0.16,
    neckDrop: 0.26,
    lead: 0.08,
    cordDiameter: 0.007,
    hookRadius: 0.009,
    mass: 0.06,
  },
  plectrum: {
    length: 0.03,
    width: 0.025,
    thickness: 0.0008,
    mass: 0.0005,
  },
};
