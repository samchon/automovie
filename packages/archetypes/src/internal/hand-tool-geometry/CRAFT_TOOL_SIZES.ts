import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

/**
 * Authored size of each kind, metres and kilograms.
 *
 * The brush is an artist's long-handled one, the baton a conductor's, the
 * needle a hand-sewing one and the knitting needle a straight one.
 */
export const CRAFT_TOOL_SIZES: Readonly<
  Record<AutoMovieArchetypeCraftTool.Kind, AutoMovieArchetypeCraftTool.ISize>
> = {
  paintbrush: { length: 0.3, radius: 0.004, grip: 0.12, mass: 0.015 },
  baton: { length: 0.4, radius: 0.004, grip: 0.04, mass: 0.02 },
  needle: { length: 0.04, radius: 0.0004, grip: 0.01, mass: 0.0005 },
  knittingNeedle: { length: 0.3, radius: 0.0025, grip: 0.1, mass: 0.01 },
};
