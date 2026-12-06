import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/*
 * The bands and build session shared by the musical instrument producers.
 */
/**
 * The original units of the instrument dimensions.
 */
export const INSTRUMENT_BUILD_UNITS: Readonly<
  Record<
    AutoMovieArchetypeInstrument.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  width: "m",
  depth: "m",
  keyHeight: "m",
  octave: "m",
  keyLength: "m",
  blackLength: "m",
  dip: "m",
  blackRise: "m",
  scale: "m",
  nut: "m",
  saddle: "m",
  bodyLength: "m",
  bodyWidth: "m",
  bodyDepth: "m",
  neck: "m",
  upperBout: "m",
  waist: "m",
  lowerBout: "m",
  rib: "m",
  neckThickness: "m",
  fingerboard: "m",
  nutSpacing: "m",
  bridgeSpacing: "m",
  bridgeHeight: "m",
  length: "m",
  diameter: "m",
  bell: "m",
  mass: "kg",
};
