import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../../../../templates/props/AutoMovieArchetypeKeyRing";

/** Units of the key ring measurements. */
export const KEY_RING_UNITS: Readonly<
  Record<AutoMovieArchetypeKeyRing.Dimension, AutoMovieModelUnit>
> = {
  ringDiameter: "m",
  wireDiameter: "m",
  keyLength: "m",
  keyWidth: "m",
  keyThickness: "m",
  swingTravel: "degrees",
  keyStep: "degrees",
  bowLength: "m",
  holeDiameter: "m",
  holeSetback: "m",
  bladeWidth: "m",
  bladeRoot: "m",
  cornerRadius: "m",
  play: "m",
  mass: "kg",
};
