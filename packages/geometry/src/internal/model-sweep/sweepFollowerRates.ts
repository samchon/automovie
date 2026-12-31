import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";
import { upperSum } from "../shape-separation/upperSum";

interface IBound {
  readonly magnitude: number;
  readonly rate: number;
}

/**
 * Bound each scalar follower's travel per unit phase from the admitted laws.
 *
 * The product rule gives |(uv)'| <= |u'| max|v| + max|u| |v'|. The
 * largest absolute slope covers both sides of every continuous table knot,
 * including a reversal that crosses the same knot twice.
 */
export function sweepFollowerRates(
  record: Pick<IModelRecord, "laws" | "drives">,
  stated: readonly IStatedPoseCoupling[],
  start: IAutoMovieModelReader.IState,
  end: IAutoMovieModelReader.IState,
): ReadonlyMap<string, number> {
  const laws = new Map((record.laws ?? []).map((law) => [law.id, law]));
  const extra = new Map(stated.map((law) => [law.id, law]));
  const known = new Map<string, IBound>();
  const rates = new Map<string, number>();
  for (const id of laws.keys()) bound(id);
  for (const id of extra.keys()) bound(id);
  return rates;

  function bound(id: string): IBound {
    const previous = known.get(id);
    if (previous) return previous;
    const from: number = start[id]![0]!;
    const to: number = end[id]![0]!;
    const endpoints: number = Math.max(Math.abs(from), Math.abs(to));
    const direct: number = upperSum(Math.max(from, to), -Math.min(from, to));
    const law = laws.get(id);
    const other = extra.get(id);
    let rate: number = 0;
    if (law) {
      for (const term of law.terms) {
        const leader: IBound = bound(term.id);
        const part: IBound = term.type === "ratio"
          ? scale(leader, Math.abs(term.ratio))
          : record.drives && Object.hasOwn(record.drives, id)
            ? { magnitude: 180, rate: leader.rate === 0 ? 0 : Infinity }
            : table(term.id, leader, term.table);
        const by: IBound | undefined = term.times === undefined ? undefined : bound(term.times);
        rate = upperSum(rate, by
          ? upperSum(product(part.rate, by.magnitude), product(part.magnitude, by.rate))
          : part.rate);
      }
    } else if (other) {
      const leader: IBound = bound(other.leader);
      rate = other.rows
        ? table(other.leader, leader, other.rows, other.repeats).rate
        : product(leader.rate, Math.abs(other.ratio!));
      // The push admission band can switch discontinuously between two rows.
      if (other.push && (direct > 0 || rate > 0)) rate = Infinity;
    } else {
      const value: IBound = { magnitude: endpoints, rate: direct };
      known.set(id, value);
      return value;
    }
    rate = Math.max(rate, direct);
    rates.set(id, rate);
    // Every interior phase is within half a transition of an endpoint.
    const value: IBound = { magnitude: upperSum(endpoints, product(rate, 0.5)), rate };
    known.set(id, value);
    return value;
  }

  function table(
    id: string, leader: IBound, rows: readonly IJointLaw.IRow[], repeats = false,
  ): IBound {
    // Only a driven leader can leave its endpoint interval. An unrelated
    // product must not turn a table's stationary plateau into a moving support.
    const margin: number = product(rates.get(id) ?? 0, 0.5);
    const from: number = start[id]![0]!;
    const to: number = end[id]![0]!;
    const least: number = -upperSum(-Math.min(from, to), margin);
    const most: number = upperSum(Math.max(from, to), margin);
    let magnitude: number = 0;
    let slope: number = 0;
    for (const [i, row] of rows.entries()) {
      magnitude = Math.max(magnitude, Math.abs(row.follower));
      if (!i) continue;
      const prior = rows[i - 1]!;
      if (!repeats && (row.leader <= least || prior.leader >= most)) continue;
      if (row.follower === prior.follower) continue;
      const change: number = upperSum(Math.max(row.follower, prior.follower), -Math.min(row.follower, prior.follower));
      const span: number = -upperSum(prior.leader, -row.leader);
      slope = Math.max(slope, span > 0 ? up(change / span) : Infinity);
    }
    return { magnitude, rate: product(slope, leader.rate) };
  }
}

function scale(leader: IBound, factor: number): IBound {
  return { magnitude: product(leader.magnitude, factor), rate: product(leader.rate, factor) };
}

function product(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : up(a * b);
}

function up(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}
