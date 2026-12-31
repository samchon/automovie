import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { holdPose } from "./holdPose";
import { rowError } from "./rowError";

/**
 * Find what holds a pose back from the first wish that it misses, or `null` where it misses none.
 *
 * What the wish misses pulls at the unknowns, and the stronger rows and the ranges bear it where it
 * drives against them. Such a row stays at its bound while the pose moves on. As a mere bound it
 * could also be left inward, where the wish misses more. The cost of the pose is nothing beside
 * that pull, and weaker rows bear none of it.
 */
export function holdMissed(
  { freedoms, ranks }: Pick<IPoseProblem, "freedoms" | "ranks">,
  { rows, misses, ease, box }: Pick<IPoseState, "rows" | "misses" | "ease" | "box">,
): IPoseHold | null {
  const missed: number = misses.findIndex(({ most }, rank) =>
    most > 1 && ranks[rank]!.phase <= 2);
  if (missed < 0) return null;
  const offsets: Float64Array = new Float64Array(freedoms.length);
  for (const row of rows[missed]!) {
    const pull: number = row.weight * rowError(row);
    if (pull === 0) continue;
    row.change.forEach((change: number, unknown: number): void => {
      offsets[unknown] = offsets[unknown]! + (pull * change) / ease.weights[unknown]!;
    });
  }
  return holdPose({ freedoms }, { rows: rows.slice(0, missed), ease: { ...ease, offsets }, box });
}
