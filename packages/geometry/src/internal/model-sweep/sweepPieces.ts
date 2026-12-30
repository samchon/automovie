import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";
import type { modelState } from "../model-runtime/modelState";
import { statedPoseCouplings } from "../model-runtime/statedPoseCouplings";
import type { ISweepMoment } from "./ISweepMoment";

/**
 * Divide the way between two states where a transmission table bends, so that every
 * coordinate runs straight in each piece. The joints and channels that no other one drives go
 * straight from the first state to the last. A follower may drive a further one, so the pieces
 * are divided until no table bends inside any. A follower of a product of two joints runs in a
 * bow, which even parts of the way follow as chords.
 *
 * @returns The moments in order, with both ends.
 */
export function sweepPieces(
  record: IModelRecord, start: IAutoMovieModelReader.IState, end: IAutoMovieModelReader.IState,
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
  const bends: readonly IBend[] = [
    ...laws.flatMap(({ terms }) =>
      terms.flatMap((term) => (term.type === "table"
        ? [{ id: term.id, inside: () => term.table.map(({ leader }) => leader) }]
        : [])),
    ),
    ...stated.flatMap(statedBend),
  ];
  const pushes: readonly IPush[] = stated.flatMap(statedPush);
  const parts: number = laws.some(({ terms }) =>
    terms.some(({ times }) => times !== undefined),
  )
    ? BOW_PARTS
    : 1;
  const moments: ISweepMoment[] = [
    { phase: 0, state: start },
    ...Array.from({ length: parts - 1 }, (_, i) => ({ phase: (i + 1) / parts, state: at((i + 1) / parts) })),
    { phase: 1, state: end },
  ];
  for (let divided: boolean = true; divided;) {
    divided = false;
    for (const { id, inside } of bends) {
      for (let i: number = moments.length - 1; i > 0; --i) {
        const a: ISweepMoment = moments[i - 1]!;
        const b: ISweepMoment = moments[i]!;
        const from: number = a.state[id]![0]!;
        const way: number = b.state[id]![0]! - from;
        if (!way) continue;
        // A knot at an end of the piece divides nothing.
        const near: number = weldDistance(Math.abs(from) + Math.abs(way));
        const knots: number[] = inside(Math.min(from, from + way), Math.max(from, from + way))
          .filter((leader) => Math.abs(leader - from) > near && Math.abs(leader - from - way) > near)
          .map((leader) => a.phase + (b.phase - a.phase) * (leader - from) / way);
        if (divide(i, a, b, knots)) divided = true;
      }
    }
    // A follower that ran ahead bends where its leader reaches it.
    for (const { id, leader, read } of pushes) {
      for (let i: number = moments.length - 1; i > 0; --i) {
        const a: ISweepMoment = moments[i - 1]!;
        const b: ISweepMoment = moments[i]!;
        const own = ({ phase }: ISweepMoment): number =>
          start[id]![0]! * (1 - phase) + end[id]![0]! * phase;
        const given = ({ state: row }: ISweepMoment): number => read(row[leader]![0]!);
        const before: number = own(a) - given(a);
        const after: number = own(b) - given(b);
        const near: number = weldDistance(
          Math.abs(own(a)) + Math.abs(own(b)) + Math.abs(given(a)) + Math.abs(given(b)),
        );
        if (
          Math.min(before, after) < -near && Math.max(before, after) > near &&
          divide(i, a, b, [a.phase + (b.phase - a.phase) * before / (before - after)])
        )
          divided = true;
      }
    }
  }
  return moments;

  /** Put the moments of these phases into one piece, or tell that none lies inside it. */
  function divide(
    index: number, a: ISweepMoment, b: ISweepMoment, phases: readonly number[],
  ): boolean {
    const inside: readonly number[] = phases
      .filter((phase) => phase > a.phase && phase < b.phase)
      .sort((x, y) => x - y);
    moments.splice(index, 0, ...inside.map((phase) => ({ phase, state: at(phase) })));
    return inside.length > 0;
  }

  function at(phase: number): IAutoMovieModelReader.IState {
    const leaders: Record<string, readonly number[]> = Object.create(null);
    for (const [id, row] of Object.entries(start)) if (!driven.has(id))
      leaders[id] =
        row.map((value, i) => value * (1 - phase) + end[id]![i]! * phase);
    // Both ends were heard already, and what lies between them can miss no more than they do.
    return state(leaders, () => {});
  }
}

/** Where the table of one leader bends, between two of its values at least. */
interface IBend {
  readonly id: string;
  readonly inside: (least: number, most: number) => readonly number[];
}

/** A follower that never falls behind what its leader gives. */
interface IPush {
  readonly id: string;
  readonly leader: string;
  readonly read: (x: number) => number;
}

function statedBend({ leader, rows, repeats, oneWay }: IStatedPoseCoupling): IBend[] {
  if (!rows) return [];
  const knots: readonly number[] = rows.map((row) => row.leader);
  if (!repeats)
    return [{ id: leader, inside: () => (oneWay ? [...knots, ...crossings(rows)] : knots) }];
  const first: number = knots[0]!;
  const period: number = knots.at(-1)! - first;
  return [{
    id: leader,
    inside: (least, most) => {
      const found: number[] = [];
      // The last knot of a round is the first one of the next.
      for (let lap: number = Math.floor((least - first) / period); first + lap * period <= most; ++lap)
        for (const knot of knots.slice(0, -1)) found.push(knot + lap * period);
      return found;
    },
  }];
}

/** Where a one-way table passes zero, at which its follower stops or starts. */
function crossings(rows: readonly IJointLaw.IRow[]): readonly number[] {
  return rows.slice(1).flatMap((next, i) => {
    const prior: IJointLaw.IRow = rows[i]!;
    return prior.follower * next.follower < 0
      ? [prior.leader + (next.leader - prior.leader) * prior.follower / (prior.follower - next.follower)]
      : [];
  });
}

function statedPush({ id, leader, rows, ratio, push }: IStatedPoseCoupling): IPush[] {
  if (!push) return [];
  return [{
    id,
    leader,
    read: rows
      ? prepareInterpolateCoupling(rows.map((row) => row.leader), rows.map((row) => row.follower))
      : (x) => x * ratio!,
  }];
}

/** Even parts of the way in which a bow is followed. A chord of an eighth leaves it by a 256th of the way at most. */
const BOW_PARTS: number = 8;
