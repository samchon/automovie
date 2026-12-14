import type { IGjkInterval } from "./IGjkInterval";

export function negateGjkInterval([lo, hi]: IGjkInterval): IGjkInterval {
  return [-hi, -lo];
}
