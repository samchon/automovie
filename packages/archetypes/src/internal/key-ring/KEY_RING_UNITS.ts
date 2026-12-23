import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";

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
  keyHalfStep: "degrees",
  keyLean: "degrees",
  keyRoot: "m",
  keyRoom: "m",
  keyEdge: "m",
  mass: "kg",
};
