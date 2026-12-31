import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Draw the hollow between the pectoral fold and the back fold of the armpit.
 *
 * The outer deltoid sets the position of each section. Its opposite side
 * needs its own arc where the broad root turns into the free arm. Bend
 * along the inner axis of that section, leaving its front and back axes
 * and its outer half alone. Both ends keep the original tangent.
 *
 * @param rows Fresh arm sketches, before seating on the trunk, in millimetres.
 * @param head Centre of the humeral head in the same frame as the sketches.
 * @param step One sketch interval reserved above the oblique tape, in millimetres.
 */
export function archHumanAxilla(
  arm: Pick<IHumanLimbTube, "frame">, rows: AutoMovieVector3Tuple[][],
  places: readonly number[], turns: readonly number[], head: AutoMovieVector3Tuple,
  pit: IHumanMeasurePlane, step: number,
): void {
  const span: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(pit.point, head), pit.normal) - step;
  if (span <= 0) return;

  // ESTIMATE across builds. Centre the bend three eighths of the way
  // from the protected interval to the head. Offset the two folds by up
  // to an eighth each, easing across the inner meridian and out to the
  // two depth axes.
  const columns = turns.flatMap((turn, k) => {
    const angle: number = AutoMovieGeometryMath.shortestDegrees(turn);
    if (Math.abs(angle) >= 90) return [];
    const edge: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 90, Math.abs(angle));
    const peak: number = span * (3 + Math.sign(angle) * edge) / 8;
    // ESTIMATE: limit the added slope to one in two along the humerus.
    // A cubic Hermite step peaks at 1.5 times its mean slope, and the
    // shorter of the two spans is always the one towards the tape.
    return [{ k, peak, depth: (1 - edge) * peak / 3 }];
  });
  // Read a section once, before any of its columns move. In particular
  // the last column must see the original first column across the wrap.
  const heights: number[][] = [];
  const above = (i: number): number[] => {
    let row = heights[i];
    if (!row) {
      row = rows[i]!.map(
        (point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(pit.point, point), pit.normal),
      );
      heights[i] = row;
    }
    return row;
  };
  // The trunk can hide a high inner crest, leaving only a shelf between
  // the chest wall and the tape. Lifting that crest deepens the notch.
  // Compare the lower silhouettes on two cuts parallel to the tape.
  // Use the lowest crossing, since the wrist sets the bearings and no
  // column need pass through the bottom of the arm on both cuts.
  const underside = (level: number): number => {
    let low: number = Infinity;
    for (let i: number = 1; i < rows.length && places[i - 1]! < 1.5; ++i) {
      if (places[i]! < 0.5) continue;
      const before = above(i - 1);
      const after = above(i);
      for (const { k } of columns) {
        const from = before[k]!;
        const to = after[k]!;
        if (from < level || to >= level) continue;
        const y = rows[i - 1]![k]![1];
        low = Math.min(low, y + (rows[i]![k]![1] - y) * (from - level) / (from - to));
      }
    }
    return low;
  };
  // ESTIMATE: on a level span cut a hollow. As the inner half rises,
  // roll down into the chest wall instead. Use the full return at a
  // rise of one in six over the half span.
  const middle = underside(step + span / 2);
  const edge = underside(step);
  const roll = Number.isFinite(middle) && Number.isFinite(edge)
    ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, span / 12, middle - edge)
    : 0;
  for (let i: number = 1; i + 1 < rows.length && places[i]! < 1.5; ++i) {
    if (places[i]! < 0.5) continue;
    const row: AutoMovieVector3Tuple[] = rows[i]!;
    const current: number[] = above(i);
    let side: AutoMovieVector3Tuple | undefined;
    for (const { k, peak, depth } of columns) {
      const free: number = current[k]! - step;
      if (free <= 0 || free >= span) continue;
      // A slanted cell can reach the tape even from above the reserved
      // interval. Keep both diagonals of every such cell unchanged.
      let clearance: number = free;
      const left: number = (k + row.length - 1) % row.length;
      const right: number = (k + 1) % row.length;
      for (let j: number = i - 1; j <= i + 1; ++j) {
        const near: number[] = above(j);
        clearance = Math.min(clearance, near[left]!, near[k]!, near[right]!);
      }
      if (clearance <= 0) continue;
      const arch: number = free < peak
        ? (1 - 2 * roll) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, peak, free)
        : fromHead((span - free) / (span - peak), roll);
      side ??= arm.frame(places[i]!).side;
      row[k] = AutoMovieGeometrySolidVector.sub(row[k]!, AutoMovieGeometrySolidVector.scale(side, depth * arch * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, free, clearance)));
    }
  }
}

/**
 * Keep the lift where the buried arm passes under the chest. Reversing
 * it here brings the arm back into the surface of the chest. ESTIMATE:
 * reserve the first third of the run from the humeral head to the bend.
 *
 * At one third the cubic has height 7/27 and slope 4/3. To arrive at
 * -1 level, change slope linearly over a ninth at either end of the
 * descent. Integrating gives 7/27 + (4/3)/18 - (5/9) * rate = -1.
 * Depth is at most a fifth of this run, so the steepest added slope
 * is (12/5)/5, below the one in two allowed on the tape side.
 */
function fromHead(t: number, roll: number): number {
  const lift = AutoMovieGeometryUnitStepOperations.smoothstep(t);
  if (t <= 1 / 3 || roll === 0) return lift;
  const rate = 12 / 5;
  const ease = 1 / 9;
  const start = t - 1 / 3;
  const end = 1 - t;
  let down: number;
  if (start < ease) down = 7 / 27 + start * (4 / 3 - (4 / 3 + rate) * start / (2 * ease));
  else if (end < ease) down = -1 + rate * end * end / (2 * ease);
  else down = -1 + rate * (end - ease / 2);
  return lift + roll * (down - lift);
}
