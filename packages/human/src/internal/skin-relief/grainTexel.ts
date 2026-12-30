import { HUMAN_SKIN_GRAIN } from "./HUMAN_SKIN_GRAIN";

const N: number = HUMAN_SKIN_GRAIN.size;

/** Pixel of a place wrapped around the tile. */
export function grainTexel(x: number, y: number): number {
  return (x & (N - 1)) + N * (y & (N - 1));
}
