import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationDependencies } from "./IRelationDependencies";
import type { IRelationThing } from "./IRelationThing";
import { relationDependencies } from "./relationDependencies";

/** Parts of the travel of one coordinate at whose borders it is read. */
const PARTS: number = 8;

/**
 * List the poses at which two things are compared: every combination of rest
 * and both ends of the coordinates that move one against the other, and the
 * inner places of each coordinate alone.
 *
 * A joint that carries both moves them as one, so it is left at rest. A joint
 * that follows others is reached through its leaders, by a law or by a coupling
 * of the stated rig, and a leader may be a channel. A turn without a range is
 * read around the whole circle. A pushed follower stands where its leader touches it.
 *
 * @param second Null for the model's own frame.
 */
export function relationStates(
  record: IModelRecord, first: IRelationThing, second: IRelationThing | null,
): readonly IAutoMovieModelReader.IState[] {
  const { laws, travels }: IRelationDependencies = relationDependencies(record);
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
    const axes: readonly IRelationDependencies.ITravel[] = travels(id);
    let rows: readonly number[][] = [[]];
    for (const [index, { ends, span: [least, most] }] of axes.entries()) {
      for (let part: number = 1; part < PARTS && most > least; ++part)
        inner.push({
          [id]: axes.map(({ rest }, axis) =>
            axis === index ? least + ((most - least) * part) / PARTS : rest,
          ),
        });
      rows = rows.flatMap((row) => ends.map((end) => [...row, end]));
    }
    states =
      states.flatMap((state) => rows.map((row) => ({ ...state, [id]: row })));
  }
  return [...states, ...inner];

  /** The joints and channels that move a joint and follow none. */
  function leaders(id: string): readonly string[] {
    const law: IJointLaw | undefined = laws.find((law) => law.id === id);
    return law ? lawLeaders(law).flatMap(leaders) : [id];
  }
}
