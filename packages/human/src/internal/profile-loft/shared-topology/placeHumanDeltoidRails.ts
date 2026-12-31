import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { findRowByPlace } from "./findRowByPlace";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";

/**
 * The nearest point to the top of the trunk opening need not carry the
 * outer breadth of either arm section. Keep the front and back folds
 * fixed while placing the two lateral supports independently.
 */
export function placeHumanDeltoidRails(
  arm: IHumanSkinSketch,
  places: readonly number[],
  columns: Float64Array,
  [back, top, front]: readonly [number, number, number, number],
  right: boolean,
  sections: IHumanJoinSections | undefined,
  bearings?: readonly number[],
): { cap: Float64Array; crest: Float64Array } | undefined {
  const frame = arm.profile?.frame;
  if (!arm.deltoid || !frame) return undefined;
  const count: number = arm.rows[0]!.length;
  const start: number = columns[back]!;
  const step: number = columns[back + 1]! - start;
  const direction: number = Math.sign(step - count * Math.round(step / count));
  const offset = (column: number): number => {
    const distance: number = direction * (column - start);
    return distance - count * Math.floor(distance / count);
  };
  const pivot: number = offset(columns[top]!);
  const end: number = offset(columns[front]!);
  const point: Float64Array = new Float64Array(3);
  const place = (station: number): Float64Array => {
    const { origin, side } = frame(station);
    const row: number = findRowByPlace(places, station);
    // Both drawings use the left arm frame. Its side points inwards.
    const extent = (address: number): number => {
      if (bearings) point.set(arm.profile!.at(station, address));
      else sampleSketchInto(arm, row, address, false, point, 0);
      return (origin[0] - point[0]!) * side[0] + (origin[1] - point[1]!) * side[1]
        + (origin[2] - point[2]!) * side[2];
    };
    // Match the outer support used by fitHumanLimb.reachSection, from
    // 45 degrees behind the outer axis to 45 ahead in 3-degree steps.
    // The wrist sets the drawing columns and the root can already be
    // buried there. Invert the wrist map only after selecting the ray.
    const first: number = bearings ? 135 : 0;
    const last: number = bearings ? 225 : count - 1;
    const stride: number = bearings ? 3 : 1;
    let best: number = first;
    let maximum: number = extent(first);
    for (let j: number = first + stride; j <= last; j += stride) {
      const reach: number = extent(j);
      if (reach > maximum) {
        best = j;
        maximum = reach;
      }
    }
    const chosen: number = bearings
      ? findRowByPlace(bearings, best - 360 * Math.floor((best - bearings[0]!) / 360))
      : best;
    const target: number = offset(chosen);
    if (pivot <= 0 || pivot >= end || target <= 0 || target >= end) {
      const retained: number = bearings ? sampleSketchStation(bearings, columns[top]!) : columns[top]!;
      if (sections) sections.notes.push({
        node: right ? "arm.right" : "arm",
        contract: "the lateral shoulder support lies between the posterior and anterior folds",
        detail: `At station ${station}, the outer column ${chosen} gives offset ${target} for the open span (0, ${end}). Kept offset ${pivot} with a signed outer reach residual of ${maximum - extent(retained)} mm at ${sections.accuracyMm} mm drawing precision.`,
      });
      return columns;
    }
    if (target === pivot) return columns;
    // Keep the same turn as the original columns for the return to the axilla.
    const landed: Float64Array = columns.slice();
    const travel: number = direction * (target - pivot);
    for (let k: number = back + 1; k < front; ++k) {
      const distance: number = offset(columns[k]!);
      const share: number = k <= top ? distance / pivot : (end - distance) / (end - pivot);
      landed[k] = columns[k]! + share * travel;
    }
    landed[top] = chosen + count * Math.round((landed[top]! - chosen) / count);
    return landed;
  };
  return { cap: place(arm.deltoid[0]), crest: place(arm.deltoid[1]) };
}
