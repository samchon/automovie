import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";

/** Units of the desk boom microphone measurements. */
export const BOOM_MIC_UNITS: Readonly<
  Record<AutoMovieArchetypeDeskBoomMic.Dimension, AutoMovieModelUnit>
> = {
  clampWidth: "m",
  clampDepth: "m",
  jawThickness: "m",
  tableThickness: "m",
  postHeight: "m",
  armDiameter: "m",
  lowerRise: "m",
  lowerReach: "m",
  lowerLength: "m",
  upperDrop: "m",
  upperReach: "m",
  springDiameter: "m",
  micDiameter: "m",
  micLength: "m",
  popDiameter: "m",
  popThickness: "m",
  popGap: "m",
  popTravel: "m",
  yawTravel: "degrees",
  lowerTravel: "degrees",
  upperTravel: "degrees",
  headDown: "degrees",
  headUp: "degrees",
  mass: "kg",
};
