import { EDGE } from "./EDGE";

export function clamp(share: number): number {
  return Math.min(1 - EDGE, Math.max(EDGE, share));
}
