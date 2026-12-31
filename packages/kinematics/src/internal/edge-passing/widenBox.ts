import { roundOutward } from "./roundOutward";

/** Move all sides of a box out by a length, rounded outward. What is nowhere stays nowhere for a finite one. */
export function widenBox(box: readonly number[], by: number): readonly number[] {
  return box.map((value, at) => (at < 3 ? roundOutward(value - by, false) : roundOutward(value + by, true)));
}
