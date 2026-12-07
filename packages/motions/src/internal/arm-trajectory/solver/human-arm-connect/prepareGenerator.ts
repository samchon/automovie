/**
 * A seeded sequence of numbers in [0, 1) (mulberry32), kept for its caller
 * outside the planner (`floor/sleep.ts`).
 * Parameter seed: The seed.
 * Returns: The reader of the sequence's number at its place, from zero.
 */
export function prepareGenerator(seed: number): (place: number) => number {
  const first: number = seed >>> 0;
  return (place: number): number => {
    const s: number = (first + Math.imul(place + 1, 0x6d2b79f5)) >>> 0;
    const once: number = Math.imul(s ^ (s >>> 15), s | 1);
    const twice: number =
      once ^ (once + Math.imul(once ^ (once >>> 7), once | 61));
    return ((twice ^ (twice >>> 14)) >>> 0) / 4294967296;
  };
}
