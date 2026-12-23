import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationThing } from "./IRelationThing";

/**
 * List the joints that move one thing against another.
 *
 * A joint that carries both moves them as one, so it does not count.
 *
 * @param second Null for the model's own frame.
 * @returns Each joint with the one its travel is set from in the end, which is
 *   itself where it follows none.
 */
export function relationJoints(
  record: IModelRecord, first: IRelationThing, second: IRelationThing | null,
): ReadonlyMap<string, string> {
  const chains: readonly (readonly string[])[] = [
    ...first.bodies.map((body) => body.joints),
    ...(second ? second.bodies.map((body) => body.joints) : [[]]),
  ];
  const moved: Map<string, string> = new Map();
  for (const id of new Set(chains.flat())) if (!chains.every((chain) => chain.includes(id))) moved.set(id, leader(id));
  return moved;

  function leader(id: string): string {
    const follows = record.model.affordances.find((site) => site.id === id)?.follows;
    return follows ? leader(follows.id) : id;
  }
}
