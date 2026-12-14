import { address } from "../subject-description/address";
import type { IModelUsage } from "./IModelUsage";
import type { IRevision } from "./IRevision";
import { prepareSelectedPrototype } from "./prepareSelectedPrototype";

/*
 * Every runtime model's elements, compact members and drawing sets in one
 * revision, computed on first use by regenerating each slot's selection once.
 */
export function usageOf(revision: IRevision): Map<string, IModelUsage> {
  if (revision.usage !== null) return revision.usage;
  const usage: Map<string, IModelUsage> = new Map();
  function entry(model: string): IModelUsage {
    let found: IModelUsage | undefined = usage.get(model);
    if (found === undefined) {
      found = { elements: 0, instances: 0, sets: [] };
      usage.set(model, found);
    }
    return found;
  }
  for (const node of revision.artifact.compiled.scene.nodes)
    entry(node.model).elements += 1;
  for (const set of revision.artifact.compiled.instanceSets) {
    const drawn: Set<string> = new Set();
    const selected = prepareSelectedPrototype(set);
    for (let slot: number = 0; slot < set.count; ++slot) {
      const model: string | null = selected(slot).model;
      if (model === null) continue;
      entry(model).instances += 1;
      drawn.add(model);
    }
    for (const model of drawn)
      entry(model).sets.push(address("instance-set", set.id));
  }
  revision.usage = usage;
  return usage;
}
