import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind. */
export const CRAFT_TOOL_KINDS: readonly AutoMovieArchetypeCraftTool.Kind[] = kindsOf<AutoMovieArchetypeCraftTool.Kind>(
  {
    paintbrush: true,
    baton: true,
    needle: true,
    knittingNeedle: true,
    loopTool: true,
  },
);
