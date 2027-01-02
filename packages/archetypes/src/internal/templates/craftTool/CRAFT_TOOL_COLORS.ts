import type { AutoMovieArchetypeCraftTool } from "../../../templates/props/tool/AutoMovieArchetypeCraftTool";

export const CRAFT_TOOL_COLORS: Readonly<Record<AutoMovieArchetypeCraftTool.IForm["material"], Readonly<Record<AutoMovieArchetypeCraftTool.Colored, string>>>> = {
  steel: { shaft: "#b9bec4", loop: "#b9bec4", ferrule: "#b9bec4", hairs: "#8a5a35", knob: "#3b3430", cork: "#b58a5a" },
  wood: { shaft: "#c8a874", loop: "#b9bec4", ferrule: "#b9bec4", hairs: "#8a5a35", knob: "#3b3430", cork: "#b58a5a" },
};
