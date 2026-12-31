import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";

/**
 * Bring the closed lips together. The slit between them is cut as wide as the
 * mesh can hold it, and both walls then move to the line between them, with the
 * round edges at which they go over into the front of the lips. An edge that
 * stayed behind would show the cells of the mesh as teeth along the line.
 *
 * @param positions The skin in metres: forward, up and right. They change in place.
 * @param clearance Maximum displacement, in mm, to reserve for the
 *   chords of a triangulated skin. Matched analytic sections need none.
 */
export function sealHumanLips(
  mouth: Pick<IHumanMouth, "half" | "middle" | "contact" | "slit">,
  positions: Float64Array,
  clearance: number = 0,
): void {
  const { half, slit: { cut, open } } = mouth;
  const spread: number = Math.max(2 * cut, SPREAD * 2 * half);
  const closed: number = CLOSED * cut;
  const run: number = (spread - closed) / spread;
  // Opposite triangles can sample the same curve at different
  // abscissas. Their chords cross when flattened all the way onto
  // it. Keep a fraction of the original separation throughout the
  // taper as well. The moving strip is wider than the greatest
  // displacement. Ignoring the small separation that stays,
  // displacement divided by spread beyond the flat wall is
  // (1 - t)² (1 - run + (2 - run) t), where t is the way along
  // the taper. Its interior maximum also bounds the flat wall.
  let travel = 1;
  if (clearance > 0) {
    const peak = run / (3 * (2 - run));
    const displacement = spread * (1 - peak) * (1 - peak) * (1 - 2 * run / 3);
    travel -= Math.min(1, clearance / displacement);
  }
  // Most vertices on the sagittal strip lie on the torso or the skull.
  // Discard whole heights before evaluating the seal at their abscissa.
  const range = mouth.middle.range;
  const low = range ? range[0] - spread : -Infinity;
  const high = range ? range[1] + spread : Infinity;
  for (let i: number = 0; i < positions.length; i += 3) {
    const height = 1000 * positions[i + 1]!;
    if (height < low || height > high) continue;
    const side: number = Math.abs(1000 * positions[i + 2]!) / half;
    if (side >= 1) continue;
    const off: number = height - mouth.middle(side);
    const far: number = Math.abs(off);
    if (far === 0 || far >= spread) continue;
    const [, ahead] = mouth.contact(side);
    const behind: number = (ahead -
      1000 * positions[i]!) /
      mouth.slit.behind(side);
    if (behind >= open.to) continue;
    // Release the whole seal once between the slit end and the cheek.
    // Tapering the flat part as well bends the wall into a hook.
    const lateral: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (1 - side) / (1 - HUMAN_LIP_SLIT_END));
    const share: number = travel * lateral
      * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (open.to - behind) / (open.to - open.from));
    const way: number = Math.max(0, (far - closed) / (spread - closed));
    const stays: number = APART / 2 * far / cut + spread * way * way * (3 - run - (2 - run) * way);
    positions[i + 1]! -= Math.sign(off) * share * (far - Math.min(far, stays)) / 1000;
  }
}
/**
 * Lips at rest touch, so both walls lie on one line. A thousandth of a millimetre
 * keeps each on its own side, by which the upper lip is told from the lower one.
 */
const APART: number = 0.001;
/** The skin of the lips takes up the way over this distance from the line between them, as a share of the mouth's width. */
const SPREAD: number = 0.06;
/** The lips lie together up to this multiple of half the cut. ESTIMATE: its walls and the round of their edges, 0.4 mm wide on a cut of 0.9 mm. */
const CLOSED: number = 1.4;
