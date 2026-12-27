import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { measureAsk } from "../statement-measuring/measureAsk";
import { prepareSweepPlan } from "../statement-measuring/prepareSweepPlan";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";

/**
 * Prepare the derivative of just the wishes that pull. A rig constraint,
 * mass, dependent reach or selected solid may need a different reader at
 * the neighbouring pose. Leave those cases to the full state reader.
 */
export function pullSlope(
  { ground, freedoms, props }: IPoseProblem,
  pulls: ReadonlyMap<IPoseRow, number>,
): ((pose: IAutoMovieResolvedPose) => Float64Array | null) | null {
  const asks = new Map<number, StatementAsk[]>();
  for (const [row, share] of pulls) {
    if (share === 0) continue;
    const { ask, statement } = row;
    if (!ask || row.implied || row.limit || row.pair >= 0 ||
      (ask.type !== "hold" &&
        ask.type !== "place" &&
        ask.type !== "measure" &&
        ask.type !== "values"))
      return null;
    const own = asks.get(statement) ?? [];
    if (!own.includes(ask)) own.push(ask);
    asks.set(statement, own);
  }
  const subset = { ...ground, asks, solids: null };
  const prepared = { ...subset, sweepPlan: prepareSweepPlan(subset, asks) };
  return (pose) => {
    const scene = sweepScene(prepared, pose, props.part.unknowns);
    const readings = new Map<StatementAsk, readonly IComparedRow[]>();
    const slope = new Float64Array(freedoms.length);
    for (const [row, share] of pulls) {
      if (share === 0) continue;
      const ask = row.ask!;
      let own = readings.get(ask);
      if (!own) {
        own = measureAsk(props.staging, scene, ask, row.statement, []);
        readings.set(ask, own);
      }
      const next = own.find(
        (one) => one.part === row.part && one.key === row.key,
      );
      if (!next) return null;
      for (let i = 0; i < slope.length; ++i)
        slope[i] =
          slope[i]! + share * ((next.change[i]! *
          freedoms[i]!.scale) /
          row.tolerance);
    }
    return slope;
  };
}
