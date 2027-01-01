import type { AutoMovieArchetypeScissors } from "../../../templates/props/tool/AutoMovieArchetypeScissors";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const SCISSORS_UNITS: Readonly<Record<AutoMovieArchetypeScissors.Dimension, AutoMovieModelUnit>> = {
  length: "m", blade: "m", bladeWidth: "m", thickness: "m", overlap: "m", ring: "m",
  bow: "m", bowHeight: "m", screw: "m", opening: "degrees", mass: "kg",
};
