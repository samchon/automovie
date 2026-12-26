import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether nothing but the root of a jointed body can meet a relation.
 *
 * Joints lie between a pelvis and its feet, so where a mass places the pelvis the joints still take
 * each foot to its contact. None lies between a pelvis and the seat below it. Then the contact gives
 * the root its place, or nothing meets it.
 */
export function placesRootAlone(
  { staging, reads }: Pick<ITimed, "staging" | "reads">,
  body: number,
  number: number,
): boolean {
  const { fixed, rig } = staging.bodies[body]!;
  if (fixed || staging.statements[number]!.statement.type !== "relation" || !rig.links.some(({ count }) => count > 0))
    return false;
  const { may } = reads.statements[number]!;
  return may.some((one) => one.body === body && one.root) && may.every(({ coordinates }) => coordinates.length === 0);
}
