import type { IHeldControl } from "./IHeldControl";
import type { IMassRow } from "./IMassRow";

/**
 * Bound what contacts have to give along a direction.
 *
 * A wrench is told in the unit of force, so its distance times the unit of length is how
 * far the contacts would have to reach, metres.
 *
 * @param direction Six parts in the order of a wrench cone.
 * @param rest What the contacts give when each holds on as far as it can.
 * @param equal Whether nothing at all is given along it beside `rest`.
 * @param length Unit of length, metres.
 * @param piece Number of the piece for a refusal.
 */
export function stateWrenchRow(
  { parts }: Pick<IHeldControl, "parts">,
  direction: readonly number[],
  rest: readonly number[],
  equal: boolean,
  length: number,
  piece: number,
): IMassRow {
  const upper: number = length *
    direction.reduce((sum, one, row) => sum + one * (rest[row]! - parts[row]!.fixed), 0);
  return {
    on: parts.flatMap(({ on }, row) => (direction[row] === 0
      ? []
      : on.map(
          ([unknown, factor]) => [unknown, factor * direction[row]! * length] as const,
        ))),
    lower: equal ? upper : -Infinity,
    upper,
    unit: length,
    states: "region",
    piece,
  };
}
