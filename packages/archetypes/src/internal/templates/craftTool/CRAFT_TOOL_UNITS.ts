import type { AutoMovieArchetypeCraftTool } from "../../../templates/props/tool/AutoMovieArchetypeCraftTool";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const CRAFT_TOOL_UNITS: Readonly<Record<AutoMovieArchetypeCraftTool.Dimension, AutoMovieModelUnit>> = {
  length: "m", radius: "m", grip: "m", mass: "kg", tipLength: "m", tipRadius: "m",
  ferrule: "m", knob: "m", knobLength: "m", eye: "m", stitch: "m", loop: "m", wire: "m",
  belly: "m", bellyHeight: "m", flat: "m", eyeWidth: "m", knobChamfer: "m",
};
