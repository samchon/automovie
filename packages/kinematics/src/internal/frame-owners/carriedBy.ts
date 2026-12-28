import type { ITimed } from "../leg-solving/ITimed";
import { ownersOfFrame } from "./ownersOfFrame";

/**
 * Numbers of the bodies that relations let some bodies carry in a phase, rising and without
 * these themselves.
 *
 * Whatever is given a part of its place by one of the group belongs to it, except what stands
 * fixed. The proof reads a group in the same way from the played motion.
 */
export function carriedBy(
  { staging, holders }: Pick<ITimed, "staging" | "holders">,
  bodies: Iterable<number>,
  phase: number,
): readonly number[] {
  const own: ReadonlySet<number> = new Set(bodies);
  const group: Set<number> = new Set(own);
  const riders: Map<number, number[]> = new Map();
  for (const { body, phase: held, relations } of holders) {
    if (held !== phase || own.has(body) || staging.bodies[body]!.fixed)
      continue;
    for (const relation of relations)
      for (const frame of staging.statements[relation]!.frames.slice(0, 2))
        for (const owner of ownersOfFrame(frame)) {
          if (owner === body) continue;
          const list: number[] | undefined = riders.get(owner);
          if (list === undefined) riders.set(owner, [body]);
          else list.push(body);
        }
  }
  // A Set visits additions in order, including each newly reached bearer once.
  for (const owner of group)
    for (const body of riders.get(owner) ?? []) group.add(body);
  return [...group].filter((body) => !own.has(body)).sort((a, b) => a - b);
}
