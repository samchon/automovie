import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { prepareBalance } from "./prepareBalance";

/**
 * Tell how hard the rows pull at a pose for what a rank goes on missing after a step.
 *
 * What a rank misses pulls at the unknowns. Where the step ends, the stronger rows that are at a bound
 * pull against it with the same force, so their pulls are the loads that balance it. An unknown at the
 * end of its range takes its own part of the force and pulls at no row.
 *
 * @param step The answer of the ranked program, with the room of the unknowns as its first rank.
 * @param rank Place of the rank that misses.
 * @returns The pull of each row in its tolerances, for a weight of 1: above 0 toward a smaller value.
 */
export function pullsOfMiss(
  { freedoms }: Pick<IPoseProblem, "freedoms">,
  { rows, ease: { weights }, box }: Pick<IPoseState, "rows" | "ease" | "box">,
  { step, missed, active }: Pick<AutoMovieKinematicsRankedProgram.IStep, "step" | "missed" | "active">,
  rank: number,
): ReadonlyMap<IPoseRow, number> {
  const pulls: Map<IPoseRow, number> = new Map();
  const count: number = freedoms.length;
  const force: Float64Array = new Float64Array(count);
  const ownRows: readonly IPoseRow[] = rows[rank]!;
  const ownMissed: Float64Array = missed[rank + 1]!;
  for (let index: number = 0; index < ownRows.length; ++index) {
    const row: IPoseRow = ownRows[index]!;
    const pull: number = row.weight * ownMissed[index]!;
    if (pull === 0) continue;
    pulls.set(row, pull);
    const { change } = row;
    for (let unknown: number = 0; unknown < count; ++unknown)
      force[unknown] = force[unknown]! + pull * change[unknown]!;
  }
  if (pulls.size === 0 || rank === 0) return pulls;
  const holding: IPoseRow[] = [];
  const changes: Float64Array[] = [];
  for (let stronger: number = 0; stronger < rank; ++stronger) {
    const own: readonly IPoseRow[] = rows[stronger]!;
    const indices: Int32Array = active[stronger + 1]!;
    for (let i: number = 0; i < indices.length; ++i) {
      const row: IPoseRow | undefined = own[indices[i]!];
      if (row !== undefined) {
        holding.push(row);
        changes.push(row.change);
      }
    }
  }
  if (holding.length === 0) return pulls;
  const free: Uint8Array = new Uint8Array(count).fill(1);
  const activeBox: Int32Array = active[0]!;
  for (let i: number = 0; i < activeBox.length; ++i) {
    const unknown: number = activeBox[i]!;
    if (
      unknown < count &&
      (step[unknown]! < 0
        ? box.least[unknown]! > -freedoms[unknown]!.step
        : box.most[unknown]! < freedoms[unknown]!.step)
    )
      free[unknown] = 0;
  }
  const rhs: Float64Array = new Float64Array(holding.length);
  for (let index: number = 0; index < holding.length; ++index) {
    const change: Float64Array = changes[index]!;
    let sum: number = 0;
    for (let unknown: number = 0; unknown < count; ++unknown)
      if (free[unknown] !== 0) sum += (change[unknown]! * force[unknown]!) / weights[unknown]!;
    rhs[index] = sum;
  }
  const loads: Float64Array = prepareBalance(changes, weights, free).load(rhs);
  for (let index: number = 0; index < holding.length; ++index)
    if (loads[index] !== 0) pulls.set(holding[index]!, -loads[index]!);
  return pulls;
}
