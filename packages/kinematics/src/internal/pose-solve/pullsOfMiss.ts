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
  const force: Float64Array = new Float64Array(freedoms.length);
  for (const [index, row] of rows[rank]!.entries()) {
    const pull: number = row.weight * missed[rank + 1]![index]!;
    if (pull === 0) continue;
    pulls.set(row, pull);
    for (let unknown: number = 0; unknown < force.length; ++unknown)
      force[unknown] = force[unknown]! + pull * row.change[unknown]!;
  }
  const free: Uint8Array = new Uint8Array(freedoms.length).fill(1);
  for (const unknown of active[0]!)
    if (
      unknown < free.length &&
      (step[unknown]! < 0 ? box.least[unknown]! > -freedoms[unknown]!.step : box.most[unknown]! < freedoms[unknown]!.step)
    )
      free[unknown] = 0;
  const holding: readonly IPoseRow[] = rows.slice(0, rank).flatMap(
    (own, stronger) =>
      Array.from(active[stronger + 1]!).flatMap((index) => own[index] ?? []),
  );
  const loads: Float64Array = prepareBalance(holding.map(({ change }) => change), weights, free).load(
    Float64Array.from(holding, ({ change }): number =>
      change.reduce(
        (sum: number, slope: number, unknown: number): number => (free[unknown] === 0
          ? sum
          : sum + (slope * force[unknown]!) / weights[unknown]!),
        0,
      ),
    ),
  );
  for (const [index, row] of holding.entries())
    if (loads[index] !== 0) pulls.set(row, -loads[index]!);
  return pulls;
}
