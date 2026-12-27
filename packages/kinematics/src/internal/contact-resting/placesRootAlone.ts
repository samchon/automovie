import type { ITimed } from "../leg-solving/ITimed";
import { approachOf } from "../target-solving/approachOf";

/**
 * Whether nothing but the root of a body can meet a relation.
 *
 * Joints lie between a pelvis and its feet, so where a mass places the pelvis the joints still take
 * each foot to its contact. None lies between a pelvis and the seat below it. Then the contact gives
 * the root its place, or nothing meets it.
 *
 * A thing without joints has only its root. It is placed so where the relation states how it is led
 * there. Without that its own way brings it to the contact, as a ball that falls to the ground.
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
