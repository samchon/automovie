import type { ICoordinate } from "./ICoordinate";

export function coordinate(
  start: number,
  min: number,
  max: number,
  span: number,
): ICoordinate {
  return {
    start,
    min,
    max,
    span,
    weight: span > 0 ? 1 / span ** 2 : 0,
    step: span * Number.EPSILON ** (1 / 3),
  };
}
