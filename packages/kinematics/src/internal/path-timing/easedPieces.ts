import type { IEasedStep } from "./IEasedStep";
import type { ITimingPieces } from "./ITimingPieces";
import { readEasedStep } from "./readEasedStep";

/**
 * One rise and one fall of the speed, with a speed at the begin that runs out beside it.
 *
 * The movement is a part of a whole step, up to the share at which its end is met. The
 * speed at the begin falls to 0 over the same time in two pieces, without a jump of the
 * acceleration. The sum is the law itself in five cubics at most.
 *
 * @param length Change of the parameter over the stretch.
 * @param start Change of the parameter per second at the begin.
 * @param share Share of the whole step at which the end is met.
 */
export function easedPieces(
  step: IEasedStep,
  from: number,
  length: number,
  start: number,
  share: number,
  duration: number,
): ITimingPieces {
  const cuts: number[] = [...step.bends.map((bend: number): number => (bend / share) * duration), ...(start > 0 ? [duration / 2] : [])]
    .filter((second: number): boolean => second > 0 && second < duration)
    .sort((a: number, b: number): number => a - b);
  const times: number[] = [0, ...new Set(cuts), duration];
  const way: number = length - (start * duration) / 2;
  const pace: number = share / duration;
  const scale: number = way / readEasedStep(step, share)[0];
  const coefficients: number[] = times.slice(0, -1).flatMap(
    (second: number, piece: number): number[] => {
      const at: number = second * pace;
      const [value, speed, acceleration] = readEasedStep(step, at);
      const middle: number = ((second + times[piece + 1]) / 2) * pace;
      const third: number = middle < step.bends[0]
        ? step.thirds[0]
        : middle < step.bends[1]
          ? step.thirds[1]
          : step.thirds[2];
      const passed: number = second / duration;
      const early: boolean = piece === 0 || passed < 0.5;
      const rest: number = 1 - passed;
      const kept: readonly number[] = early
        ? [
            passed - (2 / 3) * passed * passed * passed,
            1 - 2 * (passed * passed),
            -4 * passed,
            -4,
          ]
        : [0.5 - (2 / 3) * rest * rest * rest, 2 * (rest * rest), -4 * rest, 4];
      return [
        from + start * duration * kept[0] + scale * value,
        start * kept[1] + scale * speed * pace,
        ((start / duration) * kept[2] + scale * acceleration * (pace * pace)) / 2,
        ((start / (duration * duration)) * kept[3] + scale * third * pace * (pace * pace)) / 6,
      ];
    },
  );
  return { times, coefficients };
}
