import { IAutoMoviePropBox } from "@automovie/interface";

/**
 * Whether two axis-aligned world volumes share interior space.
 *
 * Contact is not occupancy: two boxes that meet exactly on a face, an edge or
 * a corner do not overlap, which lets a lamp stand on a table top without the
 * table reporting that the lamp is inside it. A box flat on one axis still
 * overlaps a box whose interior strictly contains that plane, but never one
 * that only reaches it, and a `NaN` coordinate makes the answer false. The
 * prop placement gate, the building placement-overlap queries and the
 * service-network gates all judge intrusion by this one test.
 *
 * @param left One world box, in metres.
 * @param right The other world box, in metres.
 * @returns True when, on every axis, each box's minimum lies strictly below
 *   the other's maximum.
 */

/**
 * Whether one axis of a declared prop volume is a real extent: both bounds
 * finite and the minimum strictly below the maximum.
 *
 * A flat or inverted axis encloses no volume, so a footprint or clearance box
 * failing it can be neither contained, borne nor overlapped. The prop
 * placement gate reports a failing axis by its path and measures only props
 * whose every declared box passes, so the report and the measurement read one
 * rule.
 *
 * @param box A declared footprint or clearance box, in metres.
 * @param axis The axis to judge.
 * @returns True only for finite bounds with min < max on that axis.
 */
export function propBoxAxisIsSound(
  box: IAutoMoviePropBox,
  axis: "x" | "y" | "z",
): boolean {
  return box.min[axis] < box.max[axis];
}
