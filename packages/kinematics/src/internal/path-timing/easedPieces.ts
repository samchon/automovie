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
  const paceSquared: number = pace * pace;
  const scale: number = way / readEasedStep(step, share)[0];
  const startDuration: number = start * duration;
  const startPerDuration: number = start / duration;
  const startPerDurationSquared: number = start / (duration * duration);
  const pieceCount: number = times.length - 1;
  const coefficients: number[] = new Array<number>(4 * pieceCount);
  for (let piece: number = 0; piece < pieceCount; ++piece) {
    const second: number = times[piece]!;
    const at: number = second * pace;
    const [value, speed, acceleration] = readEasedStep(step, at);
    const middle: number = ((second + times[piece + 1]!) / 2) * pace;
    const third: number = middle < step.bends[0]
      ? step.thirds[0]
      : middle < step.bends[1]
        ? step.thirds[1]
        : step.thirds[2];
    const passed: number = second / duration;
    const early: boolean = piece === 0 || passed < 0.5;
    let kept0: number;
    let kept1: number;
    let kept2: number;
    let kept3: number;
    if (early) {
      kept0 = passed - (2 / 3) * passed * passed * passed;
      kept1 = 1 - 2 * (passed * passed);
      kept2 = -4 * passed;
      kept3 = -4;
    } else {
      const rest: number = 1 - passed;
      kept0 = 0.5 - (2 / 3) * rest * rest * rest;
      kept1 = 2 * (rest * rest);
      kept2 = -4 * rest;
      kept3 = 4;
    }
    const base: number = 4 * piece;
    coefficients[base] = from + startDuration * kept0 + scale * value;
    coefficients[base + 1] = start * kept1 + scale * speed * pace;
    coefficients[base + 2] = (startPerDuration * kept2 + scale * acceleration * paceSquared) / 2;
    coefficients[base + 3] = (startPerDurationSquared * kept3 + scale * third * pace * paceSquared) / 6;
  }
  return { times, coefficients };
}
