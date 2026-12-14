import type { IGjkInterval } from "./IGjkInterval";

export function midpointGjkInterval(interval: IGjkInterval): number {
  const lo: number = interval[0];
  const hi: number = interval[1];
  return lo === hi ? lo : lo * 0.5 + hi * 0.5;
}
