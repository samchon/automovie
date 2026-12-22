/*
 * Existing vector lengths and analytic chart-cross arithmetic.
 */

/*
 * Share of the first-corner split's bend below which a full cell takes its
 * other diagonal (`bend`). A cell whose two splits bend alike, as the nearly
 * square cells over f1's upper lip do, keeps its first corner, so a face is cut
 * alike wherever no split is clearly flatter. Compared on
 * `shoulder.high-oblique` and `head.front`: at 0.5 the deltoid's cap kept its
 * check; at 0.9 the check is gone but for a few cells at its top edge and the
 * lip is cut as it was before any cell was turned.
 *
 * A cell neither of whose splits bends under this share of the other's is
 * undecided, and all of a face's undecided cells take one diagonal family: the
 * one whose diagonals are the shorter in sum over them. Undecided cells had
 * kept their first corner, which is the chart's, not the skin's: a mirrored
 * chart runs its phases the other way, so its first corner is the original's
 * other one, and f1's -Z hand was cut unlike the +Z hand's mirror image (its
 * vertices 0.5 mm off, 2 mm once the fork fills slid along those edges). Read
 * on lengths summed over the face, a face cut alike stays cut alike and its
 * mirror is cut as its mirror image; only a face whose two families sum to
 * exactly the same length falls back to the first corner.
 */
export const GRID_SOLID_MESH_BEND: number = 0.9;
