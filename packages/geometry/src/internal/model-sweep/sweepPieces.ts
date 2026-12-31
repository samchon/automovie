import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IAutoMovieGeometryModelSweep } from "../../model/IAutoMovieGeometryModelSweep";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";
import type { modelState } from "../model-runtime/modelState";
import { statedPoseCouplings } from "../model-runtime/statedPoseCouplings";
import { sweepFollowerRates } from "./sweepFollowerRates";

type ISweepMoment = IAutoMovieGeometryModelSweep.IMoment;

/**
 * Divide affine transmissions at table bends. A product can reverse between
 * equal endpoint values, including before a downstream table knot. In that
 * case keep the original law and bound its rates through the whole chain.
 *
 * @returns The moments in order, with both ends.
 */
export function sweepPieces(
  record: Pick<IModelRecord, "joints" | "laws" | "drives" | "statedRig">,
  start: IAutoMovieModelReader.IState, end: IAutoMovieModelReader.IState,
  state: ReturnType<typeof modelState>,
): readonly ISweepMoment[] {
  const laws = record.laws ?? [];
  const bound: ReadonlySet<string> = new Set(laws.map(({ id }) => id));
  const stated: readonly IStatedPoseCoupling[] =
    statedPoseCouplings(record.joints, record.statedRig, bound);
  // A pushed follower may run ahead of its leader, so both of its ends are stated.
  const driven: ReadonlySet<string> = new Set([
    ...bound,
    ...stated.flatMap(({ id, push }) => (push ? [] : [id])),
  ]);
  // Direct table knots are affine breakpoints only when their phase and
  // the leader evaluated there are both exact. Never weld away a short
  // interval. A nested or repeating table uses its original law instead
  // of enumerating possibly unrepresentable laps or guessing crossings.
  const knots = new Map<number, Set<string>>();
  for (const law of laws) for (const term of law.terms) {
    if (term.times !== undefined) return original();
    if (term.type !== "table") continue;
    if ((record.drives && Object.hasOwn(record.drives, law.id)) ||
        !collect(term.id, term.table)) return original();
  }
  for (const extra of stated) {
    if (extra.push || extra.repeats || extra.oneWay ||
        (extra.rows && !collect(extra.leader, extra.rows))) return original();
  }
  const moments: ISweepMoment[] = [{ phase: 0, state: start }];
  for (const phase of [...knots.keys()].sort((a, b) => a - b)) {
    const row = at(phase);
    for (const id of knots.get(phase)!) {
      const from = start[id]![0]!;
      const to = end[id]![0]!;
      if (!matches(from, to, phase, row[id]![0]!)) return original();
    }
    moments.push({ phase, state: row });
  }
  moments.push({ phase: 1, state: end });
  return moments;

  function collect(id: string, rows: readonly IJointLaw.IRow[]): boolean {
    if (driven.has(id)) return false;
    const from = start[id]![0]!;
    const to = end[id]![0]!;
    for (const { leader } of rows) {
      if (leader <= Math.min(from, to) || leader >= Math.max(from, to)) continue;
      const phase = (leader - from) / (to - from);
      if (!(phase > 0 && phase < 1) || !matches(from, to, phase, leader)) return false;
      let ids = knots.get(phase);
      if (!ids) knots.set(phase, ids = new Set());
      ids.add(id);
    }
    return true;
  }

  function matches(from: number, to: number, phase: number, value: number): boolean {
    return binary64SumProductsSign([[from], [to, phase], [-from, phase], [-value]]) === 0;
  }

  function original(): readonly ISweepMoment[] {
    const rates = sweepFollowerRates(record, stated, start, end);
    return [{ phase: 0, state: start, motion: { at, rates } }, { phase: 1, state: end }];
  }

  function at(phase: number): IAutoMovieModelReader.IState {
    const leaders: Record<string, readonly number[]> = Object.create(null);
    for (const [id, row] of Object.entries(start)) if (!driven.has(id))
      leaders[id] = row.map((value, i) => value === end[id]![i] ? value :
        value * (1 - phase) + end[id]![i]! * phase);
    // Endpoint findings belong to the request. Keep the prescribed pose past a stop.
    return state(leaders, () => {});
  }
}
