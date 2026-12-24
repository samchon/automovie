import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { IAdditionWork } from "./IAdditionWork";
import type { LaidAddition } from "./LaidAddition";
import { constantPieces } from "./constantPieces";
import { greatestSize } from "./greatestSize";
import { multiplyPieces } from "./multiplyPieces";
import { refuseAddition } from "./refuseAddition";
import { refuseCount } from "./refuseCount";
import { shiftPieces } from "./shiftPieces";
import { spanPieces } from "./spanPieces";
import { writeDecay } from "./writeDecay";
import { writeLag } from "./writeLag";
import { writeNoise } from "./writeNoise";
import { writeWave } from "./writeWave";

/**
 * Write an addition once for all its targets: its law, then that times all that scales it.
 *
 * A target follows the law alone by its delay. Until that has passed it takes the law's first
 * value. Size, measure and ramp count at the second itself, so every target begins and fades
 * within the interval.
 *
 * The tolerance is divided evenly among the steps that leave an error. An error of the law
 * grows with the greatest scale, and one of the scale with the greatest law, so both are bounded
 * before each step.
 *
 * @param tolerance Greatest error at a law of 1.
 * @param ahead The finished curve of the coordinate that a law trails.
 * @returns `null` when the addition is 0 all the time.
 */
export function layAddition(
  work: IAdditionWork,
  tolerance: number,
  ahead: IAutoMovieStagedCurve | null,
): IAutoMovieStagingResult<LaidAddition | null> {
  const { statement, addition: { law, on }, begin, end, given, scales, steps } = work;
  const each: number = tolerance / steps;
  const most: number = scales.reduce((product, scale) => product * greatestSize(scale), 1);
  if (most === 0) return { success: true, value: null };

  const last: number = Math.max(end, ...on.map(({ delay }) => end - (delay ?? 0)));
  const written = law.type === "wave" ? writeWave(law.sines, given as IAutoMovieStagedCurve, each / most)
    : law.type === "noise" ? writeNoise(law, begin, last)
      : law.type === "decay" ? writeDecay(law, given as number, begin, last, each / most)
        : law.type === "lag" ? writeLag(ahead!, law.delay, begin, last)
          : (given as IAutoMovieStagedCurve);
  if (typeof written === "number") return refuseCount(statement, written);
  if ("period" in written) return refuseAddition(statement, {
    kind: "range", value: written.period, expected: "A period above 0 all the time",
    reason: `The period falls to ${written.period} s at ${written.second} s.`, fix: "State keys of the period between which it stays above 0.",
  });

  const size: number = greatestSize(written);
  if (size === 0) return { success: true, value: null };
  let scale: IAutoMovieStagedCurve = constantPieces(1, begin, end);
  for (const one of scales) {
    const next: IAutoMovieStagedCurve | number = multiplyPieces(scale, one, each / size);
    if (typeof next === "number") return refuseCount(statement, next);
    scale = next;
  }
  const laid: Map<number, IAutoMovieStagingResult<IAutoMovieStagedCurve>> = new Map();
  return {
    success: true,
    value: (delay) => {
      const known: IAutoMovieStagingResult<IAutoMovieStagedCurve> | undefined = laid.get(delay);
      if (known) return known;
      const product: IAutoMovieStagedCurve | number = multiplyPieces(spanPieces(shiftPieces(written, delay), begin, end), scale, each);
      const answer: IAutoMovieStagingResult<IAutoMovieStagedCurve> = typeof product === "number" ? refuseCount(statement, product) : { success: true, value: product };
      laid.set(delay, answer);
      return answer;
    },
  };
}
