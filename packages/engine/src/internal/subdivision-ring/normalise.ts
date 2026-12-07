import { subdivisionRingEigenbasisDot } from "./subdivisionRingEigenbasisDot";

/*
 * The mask scaled to unit Euclidean length.
 */
export function normalise(w: readonly number[]): number[] {
  const size: number = Math.sqrt(subdivisionRingEigenbasisDot(w, w));
  return w.map((x: number): number => x / size);
}
