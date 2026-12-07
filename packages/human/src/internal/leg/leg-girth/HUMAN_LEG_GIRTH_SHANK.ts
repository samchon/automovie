/**
 * Shank rows, `[share of the shank, girth over the calf tape]`: the medians
 * over the four references of the hull girth at the row over the person's own
 * calf maximum (rows 0.15 to 0.65). The rows 0.07 (29 mm under the knee
 * centre) is the knee tape's site's neighbour and is left to the knee knot.
 */
export const HUMAN_LEG_GIRTH_SHANK: readonly (readonly [number, number])[] = [
  [0.15, 0.924],
  [0.25, 0.972],
  [0.35, 1],
  [0.5, 0.903],
  [0.65, 0.741],
  [0.8, 0.626],
  [0.9, 0.604],
];
