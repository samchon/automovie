import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { sampleSketchStation } from "./sampleSketchStation";
import { traceHumanExposure } from "./traceHumanExposure";

/**
 * Locate the first exposed thigh section for each pelvic meridian.
 *
 * The first three intervals bridge the seat. The remaining four carry
 * the gluteal return to the fixed tape. Only shorten that return where
 * the pelvic loft still covers it. The median saddle has its own law.
 */
export function placeHumanHipRails(
  sections: IHumanJoinSections,
  leg: IHumanSkinSketch,
  places: readonly number[],
  columns: Float64Array,
  side: "left" | "right",
  lastPelvicColumn: number,
  returnRow: number,
  tape: number,
): Float64Array {
  const right: boolean = side === "right";
  const owner: string = right ? "leg.right" : "leg";
  const first: number = sampleSketchStation(places, returnRow);
  const starts: Float64Array = new Float64Array(columns.length).fill(first);
  const exposed = traceHumanExposure(sections, leg, owner, ["trunk", right ? "leg" : "leg.right"], right);
  const unresolved: number[] = [];
  for (let k: number = 0; k <= lastPelvicColumn; ++k) {
    const row = exposed(columns[k]!, returnRow, tape);
    if (row === undefined) unresolved.push(k);
    else starts[k] = sampleSketchStation(places, row);
  }
  if (unresolved.length) sections.notes.push({
    node: owner, contract: "the upper thigh clears the pelvic rim before the thigh tape",
    detail: `No exposed return before station ${sampleSketchStation(places, tape)} at columns ${unresolved.join(", ")} within ${sections.accuracyMm} mm. Kept the measured thigh guide.`,
  });
  return starts;
}
