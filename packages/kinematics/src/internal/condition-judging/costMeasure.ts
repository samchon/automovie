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
  return reader.type === "rate"
    ? costMeasure(reader.of)
    : 1 + KINDS.findIndex((kinds) => kinds.includes(reader.type));
}
