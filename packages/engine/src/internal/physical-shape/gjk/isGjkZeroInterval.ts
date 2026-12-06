import type { IGjkInterval } from "./IGjkInterval";

export function isGjkZeroInterval(interval: IGjkInterval): boolean {
  return interval[0] === 0 && interval[1] === 0;
}
