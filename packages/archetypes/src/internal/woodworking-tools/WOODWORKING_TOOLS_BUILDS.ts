import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";

/** The builds of the woodworking tools. The sizes are estimates that an author can state over. */
export const WOODWORKING_TOOLS_BUILDS: AutoMovieArchetypeWoodworkingTool.IBuilds =
  {
    measuringTape: {
      back: [
        { along: 0.2, up: 0 },
        { along: 0.05, up: 0.14 },
        { along: 0, up: 0.5 },
        { along: 0.05, up: 0.86 },
        { along: 0.2, up: 1 },
      ],
      button: {
        slot: 1.04,
        width: 0.96,
        topWidth: 0.8,
        topLength: 0.84,
        edge: 0.1,
      },
    },
    chisel: { butt: 0.1, waist: 0.55 },
  };
