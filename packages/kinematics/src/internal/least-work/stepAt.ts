import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";

/** Value and speed of an eased step at a share of its time, from its third derivatives. */
export function stepAt(
  { bends, thirds }: AutoMovieKinematicsEasedStep.IStep,
  share: number,
): readonly [value: number, speed: number] {
  if (share >= 1) return [1, 0];
  let value: number = 0;
  let speed: number = 0;
  let gain: number = 0;
  let from: number = 0;
  for (const [piece, end] of [bends[0], bends[1], 1].entries()) {
    const seconds: number = Math.max(0, Math.min(end, share) - from);
    const third: number = thirds[piece]!;
    value += seconds * (speed + seconds * (gain / 2 + (seconds * third) / 6));
    speed += seconds * (gain + (seconds * third) / 2);
    gain += seconds * third;
    from = end;
  }
  return [value, speed];
}
