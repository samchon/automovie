import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/** Density of what a craft tool's shaft is made of, kilograms per cubic metre. */
export const CRAFT_TOOL_DENSITIES: Readonly<
  Record<AutoMovieArchetypeCraftTool.IForm["material"], number>
> = {
  steel: MATERIAL_DENSITIES.steel,
  wood: MATERIAL_DENSITIES.birch,
};
