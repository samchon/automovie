import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** Each microphone dimension's unit. */
export const MICROPHONE_UNITS: Readonly<
  Record<AutoMovieArchetypeMicrophone.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  tail: "m",
  minHeight: "m",
  maxHeight: "m",
  boom: "m",
  spread: "m",
  mass: "kg",
  capsuleLength: "m",
  capsuleDiameter: "m",
  windscreenDiameter: "m",
  mountLength: "m",
  clipWidth: "m",
  clipHeight: "m",
  clipThickness: "m",
  jawGap: "m",
  cableLength: "m",
  cableDiameter: "m",
  baseDiameter: "m",
  baseHeight: "m",
  rubberThickness: "m",
  neckReach: "m",
  neckRise: "m",
  neckDiameter: "m",
  grilleDiameter: "m",
  grilleLength: "m",
  muteDiameter: "m",
  muteTravel: "m",
};
