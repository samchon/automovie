import type { AutoMovieArchetypeCraftTool } from "../../../internal/models/props/tool/AutoMovieArchetypeCraftTool";

/** Craft tools of an author's own sizes throughout, metres and kilograms. */
export const OWN_CRAFT_TOOL_INPUTS = {
  paintbrush: {
    length: 0.24, radius: 0.003, grip: 0.1, mass: 0.009, tipLength: 0.018,
    tipRadius: 0.001, ferrule: 0.025,
  },
  baton: {
    length: 0.36, radius: 0.0035, grip: 0.05, mass: 0.018, tipLength: 0.28,
    tipRadius: 0.001, knob: 0.012, knobLength: 0.045,
  },
  needle: {
    length: 0.06, radius: 0.0006, grip: 0.015, mass: 0.0004, tipLength: 0.01,
    tipRadius: 0.00005, eye: 0.004,
  },
  knittingNeedle: {
    length: 0.35, radius: 0.004, grip: 0.12, mass: 0.018, tipLength: 0.015,
    tipRadius: 0.001, knob: 0.007, knobLength: 0.008, stitch: 0.03,
  },
  loopTool: {
    length: 0.18, radius: 0.005, grip: 0.1, mass: 0.03, loop: 0.02, wire: 0.0015,
  },
} as const satisfies Record<
  AutoMovieArchetypeCraftTool.Kind,
  AutoMovieArchetypeCraftTool.ISize
>;
