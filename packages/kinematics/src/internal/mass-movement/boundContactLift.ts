import type { ILevelContact } from "./ILevelContact";

/**
 * Bound the upward force of a contact, newtons.
 *
 * Its force lies in a cone around the normal, so along the upright it goes from the lowest
 * to the highest direction of that cone times the push. A contact that can hold on, or
 * that bears in every direction, has no bound here.
 *
 * @param tilts Least and greatest rise of the force for one unit of push where it slides, or `null`.
 */
export function boundContactLift(
  { normal, friction, pull, most, force }: ILevelContact,
  tilts: readonly [low: number, high: number] | null,
): readonly [least: number, most: number] {
  if (
    !normal ||
    (pull ??
    0) > 0 ||
    (!tilts &&
    (friction === null ||
    friction === Infinity))
  )
    return [-Infinity, Infinity];
  const aside: number = (friction ??
    0) *
    Math.sqrt(Math.max(0, 1 - normal.y * normal.y));
  const push: number = Math.min(most ?? Infinity, force ?? Infinity);
  const [low, high]: readonly [number, number] = tilts ??
    [normal.y - aside, normal.y + aside];
  return [low < 0 ? low * push : 0, high > 0 ? high * push : 0];
}
