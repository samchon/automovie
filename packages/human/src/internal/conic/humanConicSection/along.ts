import { clamp } from "./clamp";

export function along(previous: number, share: number): number {
  return previous + (1 - previous) * clamp(share);
}
