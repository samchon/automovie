import type { AutoMovieArchetypeMop } from "../../../templates/props/tool/AutoMovieArchetypeMop";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const MOP_UNITS: Readonly<Record<AutoMovieArchetypeMop.Dimension, AutoMovieModelUnit>> = {
  width: "m", length: "m", mass: "kg", shaftDiameter: "m", upperGripHeight: "m",
  lowerGripHeight: "m", headHeight: "m", headDepth: "m", swivel: "degrees",
  crossSize: "m", crossHeight: "m", footWidth: "m", footHeight: "m",
};
