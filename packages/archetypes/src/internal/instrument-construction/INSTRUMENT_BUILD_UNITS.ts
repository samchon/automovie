import type { AutoMovieModelUnit } from "@automovie/interface";

import type { InstrumentDimension } from "./InstrumentDimension";

/** Each instrument dimension's unit. */
export const INSTRUMENT_BUILD_UNITS: Readonly<
  Record<InstrumentDimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  keyHeight: "m",
  keys: "",
  octave: "m",
  keyLength: "m",
  blackLength: "m",
  dip: "m",
  blackRise: "m",
  scale: "m",
  guitarNeckReach: "m",
  guitarBoardLength: "m",
  guitarFingerboardLength: "m",
  guitarFingerboardMidWidth: "m",
  guitarFirstFret: "m",
  guitarFretStart: "m",
  guitarFretSpan: "m",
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
