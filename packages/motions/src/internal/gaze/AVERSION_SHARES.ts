import type { GlanceAversion } from "./GlanceAversion";

/**
 * A speaker's aversions after a look at the face, each with its share of the
 * looks away (Acarturk et al. 2021, Table 5), in the order a draw reads them.
 */
export const AVERSION_SHARES: readonly (readonly [GlanceAversion, number])[] = [
  ["right", 0.39],
  ["left", 0.19],
  ["down", 0.2],
  ["diagonal", 0.19],
  ["up", 0.03],
];
