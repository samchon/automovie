import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

/** The parts of each craft tool that has a name. */
export const CRAFT_TOOL_FORMS: Readonly<
  Record<AutoMovieArchetypeCraftTool.Kind, AutoMovieArchetypeCraftTool.IForm>
> = {
  paintbrush: {
    name: "paintbrush",
    material: "wood",
    end: "hairs",
    butt: "plain",
    grip: "precision",
  },
  baton: {
    name: "baton",
    material: "wood",
    end: "point",
    stitch: false,
    butt: "plain",
    grip: "power",
  },
  needle: {
    name: "needle",
    material: "steel",
    end: "point",
    stitch: false,
    butt: "eye",
    grip: "precision",
  },
  knittingNeedle: {
    name: "knitting needle",
    material: "wood",
    end: "point",
    stitch: true,
    butt: { material: "wood", held: false },
    grip: "precision",
  },
  loopTool: {
    name: "loop tool",
    material: "wood",
    end: "loop",
    butt: "plain",
    grip: "precision",
  },
};
