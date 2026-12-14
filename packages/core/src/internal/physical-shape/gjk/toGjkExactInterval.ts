import type { IGjkInterval } from "./IGjkInterval";

export function toGjkExactInterval(value: number): IGjkInterval {
  return [value, value];
}
