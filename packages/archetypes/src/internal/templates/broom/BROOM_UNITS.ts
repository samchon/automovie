import type { AutoMovieArchetypeBroom } from "../../../templates/props/tool/AutoMovieArchetypeBroom";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const BROOM_UNITS: Readonly<Record<AutoMovieArchetypeBroom.Dimension, AutoMovieModelUnit>> = {
  width: "m", length: "m", mass: "kg", shaftDiameter: "m", upperGripHeight: "m",
  lowerGripHeight: "m", headHeight: "m", headDepth: "m", bristle: "m", tuft: "m", tuftPitch: "m",
};
