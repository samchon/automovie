import type { IPartFacts } from "./IPartFacts";
import type { IPartOutline } from "./IPartOutline";

/**
 * Tell of a registered part model whether it contains itself and whether a seed matters to it.
 *
 * @param factsOf What a declared model says by itself, or null where none has this id.
 * @param publish Receives the answer of each member of the root's cyclic component.
 */
export function outlinePartModel(
  id: string,
  factsOf: (id: string) => IPartFacts | null,
  publish?: (member: string, outline: IPartOutline) => void,
): IPartOutline {
  type Edge = IPartFacts["references"][number];
  const incoming: Map<string, Edge[]> = new Map([[id, []]]);
  const seeded: Set<string> = new Set();
  const draws: Set<string> = new Set();
  // Map iteration visits each newly reached declaration once, even at a join.
  for (const model of incoming.keys()) {
    const facts: IPartFacts | null = factsOf(model);
    if (facts === null) continue;
    if (facts.seeded) seeded.add(model);
    if (facts.draws) draws.add(model);
    for (const { id: next, reached } of facts.references) {
      let edges: Edge[] | undefined = incoming.get(next);
      if (!edges) {
        edges = [];
        incoming.set(next, edges);
      }
      edges.push({ id: model, reached });
    }
  }
  // A seed given at a root overrides its own seed. At a reference the
  // target's seed stops propagation, even when both belong to the same cycle.
  for (const model of draws) {
    if (seeded.has(model)) continue;
    for (const edge of incoming.get(model)!)
      if (edge.reached) draws.add(edge.id);
  }
  // Of the vertices reachable from the root, only those with a path back
  // are in its component. A nonempty return path also distinguishes a loop
  // from a single vertex in a chain entering a different cycle.
  const cyclic: boolean = incoming.get(id)!.length > 0;
  if (cyclic && publish) {
    const members: Set<string> = new Set([id]);
    for (const model of members) {
      publish(model, { cyclic: true, draws: draws.has(model) });
      for (const edge of incoming.get(model)!) members.add(edge.id);
    }
  }
  return { cyclic, draws: draws.has(id) };
}
