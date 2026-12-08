import {
  AutoMovieRenderMetric,
  IAutoMovieRenderContributor,
  IAutoMovieRenderInventory,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IRankResult } from "./IRankResult";

/*
 * The dominant owners of one metric, what the report leaves unnamed, and what
 * the frame passes add.
 *
 * Sorted by cost descending, then by owner id ascending. The tie-break on the
 * id is what makes the list a property of the production rather than of the
 * order the inventory happened to visit owners in, so two runs of the same
 * design produce the same eight names.
 *
 * Ranking and accounting are two questions and one list cannot answer both. A
 * frame pass redraws the geometry the drawable owners already paid for, so its
 * cost is their sum and it can never lose a cost-descending ranking: leaving it
 * in makes the first line of the table a constant, and for the outline pass it
 * makes that line a name no production declares and no author can open. So the
 * ranking is over `own` rows alone, while passes and shared runtime storage
 * stay in the omitted count and the omitted cost. Nothing is dropped: the
 * contributors plus the omitted cost still add up to everything the inventory
 * attributed, and the totals the report checks against a limit are the
 * inventory's own, untouched.
 *
 * The `instanceSlots` and `fluidCells` rankings never had this problem and do
 * not change: a resident cost is allocated once and reused by every pass, so no
 * pass row exists to outrank the drawable that owns it.
 */
export function rankRenderTargetPasses(
  inventory: IAutoMovieRenderInventory,
  metric: AutoMovieRenderMetric,
  limit: number,
): IRankResult {
  const totals: Map<string, IAutoMovieRenderContributor> = new Map<
    string,
    IAutoMovieRenderContributor
  >();
  const passes: Map<string, IAutoMovieRenderContributor> = new Map<
    string,
    IAutoMovieRenderContributor
  >();
  const runtime: Map<string, IAutoMovieRenderContributor> = new Map<
    string,
    IAutoMovieRenderContributor
  >();
  for (const entry of inventory.owners) {
    if (entry.metric !== metric) continue;
    const into: Map<string, IAutoMovieRenderContributor> =
      entry.kind === "pass"
        ? passes
        : entry.kind === "runtime"
          ? runtime
          : totals;
    const current: IAutoMovieRenderContributor | undefined = into.get(
      entry.owner,
    );
    if (current === undefined)
      into.set(entry.owner, {
        owner: entry.owner,
        source: entry.source,
        cost: entry.cost,
      });
    else current.cost += entry.cost;
  }
  function order(
    left: IAutoMovieRenderContributor,
    right: IAutoMovieRenderContributor,
  ): number {
    return right.cost - left.cost || compareCodeUnits(left.owner, right.owner);
  }
  const ordered: IAutoMovieRenderContributor[] = [...totals.values()].sort(
    order,
  );
  const orderedPasses: IAutoMovieRenderContributor[] = [
    ...passes.values(),
  ].sort(order);
  const passCost: number = orderedPasses.reduce(
    (sum: number, entry: IAutoMovieRenderContributor): number =>
      sum + entry.cost,
    0,
  );
  const runtimeCost: number = [...runtime.values()].reduce(
    (sum: number, entry: IAutoMovieRenderContributor): number =>
      sum + entry.cost,
    0,
  );
  const omitted: IAutoMovieRenderContributor[] = ordered.slice(limit);
  return {
    contributors: ordered.slice(0, limit),
    omittedContributors: omitted.length + orderedPasses.length + runtime.size,
    omittedCost:
      omitted.reduce(
        (sum: number, entry: IAutoMovieRenderContributor): number =>
          sum + entry.cost,
        0,
      ) +
      passCost +
      runtimeCost,
    // A pass that costs nothing is a pass over an empty frame, and naming it
    // would answer a question nobody asked.
    passes:
      passCost === 0 ? null : { cost: passCost, dominant: orderedPasses[0]! },
  };
}
