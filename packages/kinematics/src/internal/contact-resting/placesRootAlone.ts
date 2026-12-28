import type { ITimed } from "../leg-solving/ITimed";
import { approachOf } from "../target-solving/approachOf";

/**
 * Whether nothing but the root of a body can meet a relation.
 *
 * When joints lie between a root and its distal ends, moving the root still leaves those
 * joints free to take each end to its contact. When no joint lies between the root and a
 * supporting contact, that contact places the root itself or nothing meets it.
 *
 * A body without joints has only its root. It is placed so where the relation states how it is led
 * there. Without that its own way brings it to the contact, as a free body falling to a surface.
 */
export function placesRootAlone(
  { staging, reads }: Pick<ITimed, "staging" | "reads">,
  body: number,
  number: number,
): boolean {
  const { fixed, rig } = staging.bodies[body]!;
  const resolved = staging.statements[number]!;
  if (fixed || resolved.statement.type !== "relation") return false;
  if (
    !rig.links.some(({ count }) => count > 0) &&
    approachOf(resolved) === null
  )
    return false;
  const { may } = reads.statements[number]!;
  return may.some((one) => one.body === body && one.root) &&
    may.every((
    { coordinates },
  ) => coordinates.length === 0);
}
