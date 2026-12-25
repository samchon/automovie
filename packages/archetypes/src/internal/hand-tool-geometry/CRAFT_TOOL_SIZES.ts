import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

/**
 * Estimated size of each kind where its author states none, metres and
 * kilograms.
 *
 * The brush is an artist's long-handled round one, the baton a conductor's
 * plain stick, the needle a hand-sewing one and the knitting needle a straight
 * one with a stop. The loop tool is a sculptor's, with a wire loop that shaves
 * clay.
 */
export const CRAFT_TOOL_SIZES: Readonly<
  Record<AutoMovieArchetypeCraftTool.Kind, AutoMovieArchetypeCraftTool.ISize>
> = {
  paintbrush: {
    length: 0.3,
    radius: 0.004,
    grip: 0.12,
    mass: 0.015,
    tipLength: 0.022,
    tipRadius: 0.0015,
    ferrule: 0.02,
  },
  baton: {
    length: 0.4,
    radius: 0.004,
    grip: 0.04,
    mass: 0.02,
    tipLength: 0.35,
    tipRadius: 0.0015,
  },
  needle: {
    length: 0.04,
    radius: 0.0004,
    grip: 0.01,
    mass: 0.0005,
    tipLength: 0.006,
    tipRadius: 0.00004,
    eye: 0.002,
  },
  knittingNeedle: {
    length: 0.3,
    radius: 0.0025,
    grip: 0.1,
    mass: 0.01,
    tipLength: 0.01,
    tipRadius: 0.0008,
    knob: 0.004,
    knobLength: 0.005,
    stitch: 0.02,
  },
  loopTool: {
    length: 0.2,
    radius: 0.006,
    grip: 0.12,
    mass: 0.025,
    loop: 0.013,
    wire: 0.001,
  },
};
