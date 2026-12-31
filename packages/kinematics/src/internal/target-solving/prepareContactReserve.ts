import type { AutoMovieCompilerSide, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { MET } from "../pose-solve/MET";
import { askRange } from "../statement-measuring/askRange";
import type { indexPairs } from "./indexPairs";

type Pair = AutoMovieKinematicsStatementMeasuring.ISolidPair;

/**
 * A proximal joint can move the pad of a later joint. Give its solid law
 * the same interior contact point that the pad's own solve will use. Only
 * the reserve travels between parts. Each goal stays with its own joints.
 *
 * A selected subset or a goal over several pairs does not name a unique
 * whole-link contact. Such pairs keep their ordinary reserve.
 */
export function prepareContactReserve(
  { staging, seconds, second, side }: {
    readonly staging: IAutoMovieResolvedStaging;
    readonly seconds: Float64Array;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
  },
  { pairs, slack }: AutoMovieKinematicsStatementMeasuring.ISolids,
  { byStatement }: ReturnType<typeof indexPairs>,
): ((pair: Pair, own: ReadonlySet<number>) => Pair) | undefined {
  if (slack === 0) return undefined;
  const key = ({ a, b }: Pair["pair"]) => a < b ? a + ":" + b : b + ":" + a;
  const caps = new Map<string, { goal: number; most: number; reserve: number }>();
  for (const [goal, indices] of byStatement) {
    if (indices.length !== 1) continue;
    const entry = pairs[indices[0]!]!;
    const resolved = staging.statements[goal]!;
    const { statement, from, to } = resolved;
    if (entry.selected || entry.pair.type !== "apart" || statement.type !== "goal" ||
      statement.aim.type !== "measure" || statement.aim.measure.type !== "clearance" ||
      second < seconds[from]! || second > seconds[to]!) continue;
    const { aim } = resolveMeasures(resolved, seconds);
    if (!aim) continue;
    const { most } = askRange(aim, second, side);
    const reserve = 0.5 * MET * (aim.tolerance ?? staging.staging.tolerance.distance);
    // Open upper clearance bounds carry Infinity; only a bounded nonnegative cap sets a reserve.
    if (most >= 0 && most < Infinity && reserve > 0 && reserve < slack) {
      const id = key(entry.pair);
      const previous = caps.get(id);
      if (!previous || most < previous.most || (most === previous.most && reserve < previous.reserve))
        caps.set(id, { goal, most, reserve });
    }
  }
  if (!caps.size) return undefined;
  return (entry, own) => {
    if (entry.selected || entry.pair.type !== "apart" ||
      (entry.statement !== null && staging.statements[entry.statement]!.statement.type === "goal"))
      return entry;
    const cap = caps.get(key(entry.pair));
    return cap && cap.most === entry.pair.gap && !own.has(cap.goal)
      ? { ...entry, contactReserve: cap.reserve }
      : entry;
  };
}
