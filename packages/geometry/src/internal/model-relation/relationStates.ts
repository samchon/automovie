import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationThing } from "./IRelationThing";

/**
 * List the poses at which two things are compared: every combination of rest
 * and both ends of the coordinates that move one against the other.
 *
 * A joint that carries both moves them as one, so it is left at rest. A joint
 * that follows another is reached through its leader. A coordinate without a
 * range has no end.
 *
 * @param second Null for the model's own frame.
 */
export function relationStates(
  record: IModelRecord, first: IRelationThing, second: IRelationThing | null,
): readonly IAutoMovieModelReader.IState[] {
  const chains: readonly (readonly string[])[] = [
    ...first.bodies.map((body) => body.joints),
    ...(second ? second.bodies.map((body) => body.joints) : [[]]),
  ];
  const drivers: Set<string> = new Set();
  for (const id of new Set(chains.flat()))
    if (
    !chains.every((chain) => chain.includes(id))
  )
    drivers.add(leader(id));
  let states: Record<string, readonly number[]>[] = [{}];
  for (const id of drivers) {
    const { axes } = record.joints.find((joint) => joint.id === id)!;
    let rows: readonly number[][] = [[]];
    for (const { range } of axes) {
      const ends: readonly number[] = [...new Set([0, ...(range ?? [])])];
      rows = rows.flatMap((row) => ends.map((end) => [...row, end]));
    }
    states =
      states.flatMap((state) => rows.map((row) => ({ ...state, [id]: row })));
  }
  return states;

  function leader(id: string): string {
    const follows = record.model.affordances.find(
      (site) => site.id === id,
    )?.follows;
    return follows ? leader(follows.id) : id;
  }
}
