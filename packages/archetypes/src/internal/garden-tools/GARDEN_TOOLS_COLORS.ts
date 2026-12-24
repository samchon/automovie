import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

const PLANT = { soil: "#4a3323", stem: "#6da84a", leaf: "#4f8b3a" } as const;

const POT = { pot: "#3f4247" } as const;

/** Authored colors of each garden tool; no product was matched. */
export const GARDEN_TOOLS_COLORS: AutoMovieArchetypeGardenTool.IColors = {
  handTrowel: { handle: "#9c6b3f", neck: "#b9bec4", blade: "#8f969c" },
  pruningShears: {
    grip: "#c8432b",
    fixedBlade: "#9aa1a7",
    turningBlade: "#c4c9ce",
    bolt: "#55595e",
  },
  seedling: { ...POT, ...PLANT },
  seedlingPlug: PLANT,
  nurseryPot: POT,
};
