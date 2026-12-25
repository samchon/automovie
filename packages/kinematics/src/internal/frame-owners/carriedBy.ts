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
  for (let size: number = -1; size !== group.size; ) {
    size = group.size;
    for (const { body, phase: held, relations } of holders) {
      if (held !== phase || group.has(body) || staging.bodies[body]!.fixed)
        continue;
      const isCarried: boolean = relations.some((relation) =>
        staging.statements[relation]!.frames.slice(0, 2).some((frame) =>
          ownersOfFrame(frame).some((one) => group.has(one)),
        ),
      );
      if (isCarried) group.add(body);
    }
  }
  return [...group].filter((body) => !own.has(body)).sort((a, b) => a - b);
}
