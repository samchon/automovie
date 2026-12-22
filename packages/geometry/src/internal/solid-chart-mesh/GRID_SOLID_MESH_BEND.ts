/*
 * Existing vector lengths and analytic chart-cross arithmetic.
 */

/*
 * Share of the first-corner split's bend below which a full cell takes its
 * other diagonal (`bend`). A cell whose two splits bend alike, as nearly square
 * cells do, is left undecided, so a face is cut alike wherever no split is
 * clearly flatter. Own: a tenth keeps rounding from deciding a cell; a share as
 * low as one half leaves a sheared face its check of alternating slopes.
 *
 * A cell neither of whose splits bends under this share of the other's is
 * undecided, and all of a face's undecided cells take one diagonal family: the
 * one whose diagonals are the shorter in sum over them. The first corner cannot
 * decide them, for it is the chart's, not the skin's: a mirrored chart runs its
 * phases the other way, so its first corner is the original's other one, and a
 * mirrored part would be cut unlike the original's mirror image. Read on
 * lengths summed over the face, a face cut alike stays cut alike and its
 * mirror is cut as its mirror image; only a face whose two families sum to
 * exactly the same length falls back to the first corner.
 */
export const GRID_SOLID_MESH_BEND: number = 0.9;
