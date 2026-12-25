import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

/** The knob that a named tool without one gets once its author states its size. */
export const CRAFT_TOOL_KNOBS: Readonly<
  Partial<Record<AutoMovieArchetypeCraftTool.Kind, AutoMovieArchetypeCraftTool.IKnob>>
> = {
  baton: { material: "cork", held: true },
};
