import type { ITurning } from "./ITurning";

/**
 * The fewest equal pieces of a turning segment, from `start` to `end`
 * seconds, whose neighbouring keys turn at most `step` degrees apart.
 */
export function prepareSplit(
  turning: ITurning,
  step: number,
): (start: number, end: number) => number {
  return (start: number, end: number): number => {
    for (let count: number = 1; ; ++count) {
      let within: boolean = true;
      for (let k: number = 0; k < count && within; ++k)
        within =
          Math.abs(
            turning.turn(start + ((k + 1) * (end - start)) / count) -
              turning.turn(start + (k * (end - start)) / count),
          ) <= step;
      if (within) return count;
    }
  };
}
