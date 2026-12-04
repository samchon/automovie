import { SAMPLES } from "./SAMPLES";

export function softness(pitch: number, gap: number): number {
  return SAMPLES * Math.max(pitch, gap);
}
