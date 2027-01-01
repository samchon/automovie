import type { AutoMovieArchetypeShovel } from "../../../templates/props/tool/AutoMovieArchetypeShovel";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const SHOVEL_UNITS: Readonly<Record<AutoMovieArchetypeShovel.Dimension, AutoMovieModelUnit>> = {
  width: "m", crossbar: "m", length: "m", mass: "kg", shaftDiameter: "m", bladeHeight: "m",
  gripHeight: "m", sheet: "m", dish: "m", step: "m", forkHeight: "m", armThickness: "m",
  armDepth: "m", barDiameter: "m",
};
