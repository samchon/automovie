import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { modelState } from "../model-runtime/modelState";
import type { ISweepMoment } from "./ISweepMoment";

/**
 * Divide the way between two states where a transmission table bends, so that every
 * coordinate runs straight in each piece. The joints that no other one drives go straight
 * from the first state to the last. A follower may drive a further one, so the pieces are
 * divided until no table bends inside any.
 *
 * @returns The moments in order, with both ends.
 */
export function sweepPieces(
  record: IModelRecord, start: IAutoMovieModelReader.IState, end: IAutoMovieModelReader.IState,
  state: ReturnType<typeof modelState>,
): readonly ISweepMoment[] {
  const followers = record.model.affordances.flatMap(({ id, follows }) =>
    follows ? [{ id, follows }] : [],
  );
  const driven: Set<string> = new Set(followers.map(({ id }) => id));
  const moments: ISweepMoment[] = [
    { phase: 0, state: start },
    { phase: 1, state: end },
  ];
  for (let divided: boolean = true; divided;) {
    divided = false;
    for (const { follows } of followers) {
      if (follows.type !== "table") continue;
      for (let i: number = moments.length - 1; i > 0; --i) {
        const a: ISweepMoment = moments[i - 1]!;
        const b: ISweepMoment = moments[i]!;
        const from: number = a.state[follows.id]![0]!;
        const way: number = b.state[follows.id]![0]! - from;
        if (!way) continue;
        const inside: number[] = follows.table.map(({ leader }) => (leader - from) / way)
          .filter((share) => share > EDGE && share < 1 - EDGE)
          .map((share) => a.phase + (b.phase - a.phase) * share)
          .filter((phase) => phase > a.phase && phase < b.phase)
          .sort((x, y) => x - y);
        if (!inside.length) continue;
        moments.splice(
          i,
          0,
          ...inside.map((phase) => ({ phase, state: at(phase) })),
        );
        divided = true;
      }
    }
  }
  return moments;

  function at(phase: number): IAutoMovieModelReader.IState {
    const leaders: Record<string, readonly number[]> = Object.create(null);
    for (const { id } of record.joints) if (!driven.has(id))
      leaders[id] =
        start[id]!.map((value, i) => value * (1 - phase) + end[id]![i]! * phase);
    // Both ends were heard already, and what lies between them can miss no more than they do.
    return state(leaders, () => {});
  }
}

/** Share of a piece within which a knot counts as its end, far above the rounding of a phase. */
const EDGE: number = 1e-12;
