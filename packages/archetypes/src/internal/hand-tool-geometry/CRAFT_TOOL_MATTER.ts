import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/** What a craft tool's shaft is made of: its density in kg/m^3 and its colour. */
export const CRAFT_TOOL_MATTER: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IForm["material"],
    { density: number; color: string }
  >
> = {
  steel: { density: MATERIAL_DENSITIES.steel, color: "#b9bec4" },
  wood: { density: MATERIAL_DENSITIES.birch, color: "#c8a874" },
};
