import type { IHumanHairStroke } from "./IHumanHairStroke";

/**
 * Shared direct and masked scalp silhouettes in the guide's local chart.
 *
 * ESTIMATE for the comparison fixture. The width of an optical clump
 * pitch is the authored strip width divided by twelve. Uniform tip ranks
 * from 3/4 to 1 give mean length 7/8. A root width of 11/12 pitch leaves
 * a gap and gives total triangle area 77/192 of the chart. Each third
 * contains four complete clumps with one texel of clear padding per side.
 * A step of seven is coprime to twelve and interleaves the tip ranks.
 */
export const HUMAN_HAIR_STROKES: readonly IHumanHairStroke[] = Object.freeze(
  Array.from({ length: 12 }, (_: unknown, i: number): IHumanHairStroke =>
    Object.freeze({
      left: (i + 1 / 24) / 12,
      right: (i + 23 / 24) / 12,
      tip: 1 - ((7 * i) % 12) / 44,
    }),
  ),
);
