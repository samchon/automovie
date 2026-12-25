import type { IMeasureRange } from "./IMeasureRange";

/** The range of a measure that is multiplied by a factor and then moved. */
export function scaleRange(
  range: IMeasureRange,
  factor: number,
  shift: number = 0,
): IMeasureRange {
  const at = (value: number): number => value * factor + shift;
  const [one, other]: readonly [number, number] = [
    at(range.least),
    at(range.most),
  ];
  return {
    ...range,
    least: Math.min(one, other),
    most: Math.max(one, other),
    first: at(range.first),
    last: at(range.last),
    samples: range.samples &&
      range.samples.map(([second, value]) => [second, at(value)] as const),
  };
}
