/**
 * Authored build of the floating goal behind its ruled mouth, metres. The rules
 * give the mouth, the bars and the pocket's least depth, and none of these.
 *
 * - `rows`, `columns`: the net's meshes down and across.
 * - `rear`: the height of the net's rear edge above the water.
 * - `float`: a float's width and height, its middle `out` from the post's middle
 *   and `sink` below the water.
 * - `stay`: a stay's radius and the `foot` of the rear one above the water.
 * - `cord`: a net cord's radius.
 */
export const WATER_POLO_GOAL_BUILD = {
  rows: 8,
  columns: 23,
  rear: 0.66,
  float: { width: 0.14, height: 0.13, out: 0.08, sink: 0.03 },
  stay: { radius: 0.017, foot: 0.03 },
  cord: 0.003,
} as const;
