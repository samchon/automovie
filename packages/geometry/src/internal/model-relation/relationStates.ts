import type { IAutoMovieModelReader } from "@automovie/interface";

import { couplingTerms } from "../articulated-rig/couplingTerms";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationThing } from "./IRelationThing";

/** Parts of the travel of one coordinate at whose borders it is read. */
const PARTS: number = 8;

/** Degrees of a turn that has no end. */
const CIRCLE: readonly [number, number] = [0, 360];

/**
 * List the poses at which two things are compared: every combination of rest
 * and both ends of the coordinates that move one against the other, and the
 * inner places of each coordinate alone.
 *
 * A joint that carries both moves them as one, so it is left at rest. A joint
 * that follows others is reached through its leaders. A turn without a range is
 * read around the whole circle.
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
    for (const leader of leaders(id)) drivers.add(leader);
  const inner: Record<string, readonly number[]>[] = [];
  let states: Record<string, readonly number[]>[] = [{}];
  for (const id of drivers) {
    const { axes } = record.joints.find((joint) => joint.id === id)!;
    let rows: readonly number[][] = [[]];
    for (const [index, { range }] of axes.entries()) {
      const [least, most]: readonly [number, number] = range ?? CIRCLE;
      for (let part: number = 1; part < PARTS && most > least; ++part)
        inner.push({
          [id]: axes.map((_, axis) =>
            axis === index ? least + ((most - least) * part) / PARTS : 0,
          ),
        });
      const ends: readonly number[] = [...new Set([0, ...(range ?? [])])];
      rows = rows.flatMap((row) => ends.map((end) => [...row, end]));
    }
    states =
      states.flatMap((state) => rows.map((row) => ({ ...state, [id]: row })));
  }
  return [...states, ...inner];

  /** The joints that move a joint and follow none. */
  function leaders(id: string): readonly string[] {
    const follows = record.model.affordances.find(
      (site) => site.id === id,
    )?.follows;
    return follows ? couplingTerms(follows).flatMap((term) => leaders(term.id)) : [id];
  }
}
