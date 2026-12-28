import type { IMeasureReader } from "../motion-measuring/IMeasureReader";

/** The kinds of measures from the cheapest to the dearest. */
const KINDS: readonly (readonly IMeasureReader["type"][])[] = [
  ["coordinate", "load", "comfort"],
  ["distance", "angle", "direction", "speed"],
  ["slip", "travel"],
  ["cover"],
  ["volume"],
  ["support"],
  ["solids"],
  ["power"],
  ["effort"],
];

/**
 * Place of a measure in the order of cost, above 0. A rate costs what its measure costs.
 *
 * The order is fixed, so an answer never depends on how fast something was.
 */
export function costMeasure(reader: IMeasureReader): number {
  let current: IMeasureReader = reader;
  while (current.type === "rate") current = current.of;
  return 1 + KINDS.findIndex((kinds) => kinds.includes(current.type));
}
