import type { IAutoMovieModelReader } from "@automovie/interface";

import { couplingTerms } from "../articulated-rig/couplingTerms";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { modelState } from "../model-runtime/modelState";
import type { ISweepMoment } from "./ISweepMoment";

/** Even parts of the way in which a bow is followed. A chord of an eighth leaves it by a 256th of the way at most. */
const BOW_PARTS: number = 8;

/**
 * Divide the way between two states where a transmission table bends, so that every
 * coordinate runs straight in each piece. The joints that no other one drives go straight
 * from the first state to the last. A follower may drive a further one, so the pieces are
 * divided until no table bends inside any. A follower of a product of two joints runs in a
 * bow, which even parts of the way follow as chords.
 *
 * @returns The moments in order, with both ends.
 */
export function sweepPieces(
  record: IModelRecord, start: IAutoMovieModelReader.IState, end: IAutoMovieModelReader.IState,
  state: ReturnType<typeof modelState>,
): readonly ISweepMoment[] {
  const { affordances } = record.model;
  const driven: Set<string> = new Set(affordances.flatMap(({ id, follows }) => (follows ? [id] : [])));
  const tables = affordances.flatMap(({ follows }) =>
    follows ? couplingTerms(follows).flatMap((term) => (term.type === "table" ? [term] : [])) : [],
  );
  const parts: number = affordances.some(({ follows }) => follows && couplingTerms(follows).some(({ times }) => times !== undefined))
    ? BOW_PARTS
    : 1;
  const moments: ISweepMoment[] = [
    { phase: 0, state: start },
    ...Array.from({ length: parts - 1 }, (_, i) => ({ phase: (i + 1) / parts, state: at((i + 1) / parts) })),
    { phase: 1, state: end },
  ];
  for (let divided: boolean = true; divided;) {
    divided = false;
    for (const { id, table } of tables) {
      for (let i: number = moments.length - 1; i > 0; --i) {
        const a: ISweepMoment = moments[i - 1]!;
        const b: ISweepMoment = moments[i]!;
        const from: number = a.state[id]![0]!;
        const way: number = b.state[id]![0]! - from;
        if (!way) continue;
        // A knot at an end of the piece divides nothing.
        const near: number = weldDistance(Math.abs(from) + Math.abs(way));
        const inside: number[] = table
          .filter(({ leader }) => Math.abs(leader - from) > near && Math.abs(leader - from - way) > near)
          .map(({ leader }) => a.phase + (b.phase - a.phase) * (leader - from) / way)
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
