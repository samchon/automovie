import type { IEasedStep } from "./IEasedStep";

/** Value, speed and acceleration of a step at a share of its time, 0 to 1. */
export function readEasedStep(
  { bends, thirds }: IEasedStep,
  share: number,
): readonly [value: number, speed: number, acceleration: number] {
  // Behind the last bend it is read from its end, where all three are known. So no
  // small speed is left over from a difference of large numbers there.
  if (share > bends[1]) {
    const rest: number = 1 - share;
    return [
      1 - (thirds[2] * rest * rest * rest) / 6,
      (thirds[2] * rest * rest) / 2,
      -thirds[2] * rest,
    ];
  }
  const late: number = Math.max(0, share - bends[0]);
  const change: number = thirds[1] - thirds[0];
  return [
    (thirds[0] * share * share * share + change * late * late * late) / 6,
    (thirds[0] * share * share + change * late * late) / 2,
    thirds[0] * share + change * late,
  ];
}
