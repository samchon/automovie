import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";

/**
 * List every combination of rest and both ends of the coordinates of some
 * joints. A coordinate without a range has no end.
 *
 * @param leaders Joints whose travel follows no other.
 */
export function relationStates(record: IModelRecord, leaders: Iterable<string>): readonly IAutoMovieModelReader.IState[] {
  let states: Record<string, readonly number[]>[] = [{}];
  for (const id of new Set(leaders)) {
    const { axes } = record.joints.find((joint) => joint.id === id)!;
    let rows: readonly number[][] = [[]];
    for (const { range } of axes) {
      const ends: readonly number[] = [...new Set([0, ...(range ?? [])])];
      rows = rows.flatMap((row) => ends.map((end) => [...row, end]));
    }
    states = states.flatMap((state) => rows.map((row) => ({ ...state, [id]: row })));
  }
  return states;
}
