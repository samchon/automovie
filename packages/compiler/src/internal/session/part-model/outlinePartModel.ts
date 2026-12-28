import type { IPartFacts } from "./IPartFacts";
import type { IPartOutline } from "./IPartOutline";

/**
 * Tell of a registered part model whether it contains itself and whether a seed matters to it.
 *
 * @param factsOf What a declared model says by itself, or null where none has this id.
 */
export function outlinePartModel(
  id: string,
  factsOf: (id: string) => IPartFacts | null,
): IPartOutline {
  let cyclic: boolean = false;
  let draws: boolean = false;
  /** The models that are left, with whether the seed of the root comes to their roots. */
  const left: Map<string, boolean> = new Map([[id, true]]);
  // A map gives what is set during its walk, so a model that the seed reaches later comes again.
  for (const [model, given] of left) {
    const facts: IPartFacts | null = factsOf(model);
    if (facts === null) continue;
    // The given seed takes the place of the one that the root has itself.
    const open: boolean = given && (model === id || !facts.seeded);
    draws ||= open && facts.draws;
    for (const { id: next, reached } of facts.references) {
      cyclic ||= next === id;
      const known: boolean | undefined = left.get(next);
      const goes: boolean = open && reached;
      if (known === true || known === goes) continue;
      left.delete(next);
      left.set(next, goes);
    }
    if (cyclic && draws) break;
  }
  return { cyclic, draws };
}
