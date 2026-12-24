import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

/** Authored colors of a craft tool by what its shaft is made of, which its author may replace. */
export const CRAFT_TOOL_COLORS: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IForm["material"],
    Readonly<Record<AutoMovieArchetypeCraftTool.Colored, string>>
  >
> = {
  steel: {
    shaft: "#b9bec4",
    loop: "#b9bec4",
    ferrule: "#b9bec4",
    hairs: "#8a5a35",
    knob: "#3b3430",
    cork: "#b58a5a",
  },
  wood: {
    shaft: "#c8a874",
    loop: "#b9bec4",
    ferrule: "#b9bec4",
    hairs: "#8a5a35",
    knob: "#3b3430",
    cork: "#b58a5a",
  },
};
