import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAdditionWave,
} from "@automovie/interface";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAdditionWork } from "./IAdditionWork";
import type { LaidAddition } from "./LaidAddition";
import { constantPieces } from "./constantPieces";
import { greatestSize } from "./greatestSize";
import { lawSize } from "./lawSize";
import { leaveHeld } from "./leaveHeld";
import { multiplyPieces } from "./multiplyPieces";
import { reachPieces } from "./reachPieces";
import { shiftPieces } from "./shiftPieces";
import { spanPieces } from "./spanPieces";
import { tellAddition } from "./tellAddition";
import { writeDecay } from "./writeDecay";
import { writeLag } from "./writeLag";
import { writeNoise } from "./writeNoise";
import { writeWave } from "./writeWave";

/**
 * Write an addition once for all its targets: its law, then that times all that scales it.
 *
 * A target follows the law alone by its delay. Until that has passed it takes the law's first
 * value, and with a ramp it leaves that value at rest. Size, measure and ramp count at the second
 * itself, so every target begins and fades within the interval.
 *
 * The tolerance is divided evenly among the steps that leave an error. An error of the law
 * grows with the greatest scale, and one of the scale with the greatest law, so both are bounded
 * before each step. A step that takes more pieces than a curve may have is written as fine as
 * it fits.
 *
 * @param tolerance Greatest error at a law of 1.
 * @param ahead The finished curve of the coordinate that a law trails.
 * @param findings Gets what was written less finely or not at all.
 * @returns `null` when the addition is 0 all the time or cannot be written.
 */
export function layAddition(
  work: IAdditionWork,
  tolerance: number,
  ahead: IAutoMovieStagedCurve | null,
  findings: StagedFinding[],
): LaidAddition | null {
  const { statement, addition: { law, on, ramp }, begin, end, given, scales, steps } = work;
  const each: number = steps === 0 ? 0 : tolerance / steps;
  const scaleSizes: readonly number[] = scales.map(greatestSize);
  const most: number = scaleSizes.reduce(
    (product, scaleSize) => product * scaleSize,
    1,
  );
  if (most === 0) return null;

  const last: number = Math.max(
    end,
    ...on.map(({ delay }) => end - (delay ?? 0)),
  );
  const written = law.type === "wave"
    ? reach(lawSize(work, []), each / most, wave(law))
    : law.type === "decay"
      ? reach(lawSize(work, []), each / most, (error) =>
          writeDecay(law, given as number, begin, last, error),
        )
      : law.type === "noise"
        ? reach(0, 0, () => writeNoise(law, begin, last))
        : law.type === "lag"
          ? writeLag(ahead!, law.delay, begin, last)
          : (given as IAutoMovieStagedCurve);
  if (written === null) return null;
  if ("period" in written) {
    findings.push(
      tellAddition(statement, {
        kind: "range",
        value: written.period,
        expected: "A period above 0 all the time",
        reason: `The period falls to ${written.period} s at ${written.second} s, so the addition is left out.`,
        fix: "State keys of the period between which it stays above 0.",
      }),
    );
    return null;
  }

  const size: number = greatestSize(written);
  if (size === 0) return null;
  let scale: IAutoMovieStagedCurve = constantPieces(1, begin, end);
  let greatest: number = 1;
  for (let index: number = 0; index < scales.length; ++index) {
    const one: IAutoMovieStagedCurve = scales[index]!;
    if (
      index === 0 &&
      one.repeats === undefined &&
      one.times[0] === begin &&
      one.times[one.times.length - 1] === end
    ) {
      scale = one;
      greatest = scaleSizes[0]!;
      continue;
    }
    const before: IAutoMovieStagedCurve = scale;
    const next: IAutoMovieStagedCurve | null = reach(
      greatest * scaleSizes[index]!,
      each / size,
      (error) => multiplyPieces(before, one, error),
    );
    if (next === null) return null;
    scale = next;
    if (index + 1 < scales.length) greatest = greatestSize(scale);
  }
  let finalGreatest: number | undefined = scales.length <= 1 ? greatest : undefined;
  const laid: Map<number, IAutoMovieStagedCurve | null> = new Map();
  return (delay) => {
    const known: IAutoMovieStagedCurve | null | undefined = laid.get(delay);
    if (known !== undefined) return known;
    finalGreatest ??= greatestSize(scale);
    const scaleBound: number = finalGreatest;
    const held: IAutoMovieStagedCurve = spanPieces(
      shiftPieces(written, delay),
      begin,
      end,
    );
    // An addition that grows from nothing also sets out gently where it is late. Half of the error serves that.
    const law: IAutoMovieStagedCurve = ramp > 0
      ? leaveHeld(held, written.times[0]! + delay, each / 2 / scaleBound)
      : held;
    const product: IAutoMovieStagedCurve | null = reach(
      size * scaleBound,
      law === held ? each : each / 2,
      (error) => multiplyPieces(law, scale, error),
    );
    laid.set(delay, product);
    return product;
  };

  /**
   * Advance the harmonics once, even if the curve must be fitted again.
   *
   * @reference [MIT, Fourier series, time shift](https://ocw.mit.edu/courses/2-161-signal-processing-continuous-and-discrete-fall-2008/3ab918dbe6a0376dbd9216e404fee31b_fourier.pdf#page=12)
   */
  function wave(
    { sines, phase = 0 }: AutoMovieResolvedNumbers<IAutoMovieStagingAdditionWave>,
  ): (
    error: number,
  ) => ReturnType<typeof writeWave> {
    type Sine = IAutoMovieStagingAdditionWave.ISine;
    const shifted: readonly Sine[] = phase === 0
      ? sines
      : sines.map(
          (one: Sine, index: number): Sine => ({
            ...one,
            phase: one.phase + (index + 1) * phase,
          }),
        );
    return (error: number): ReturnType<typeof writeWave> => writeWave(
      shifted,
      given as IAutoMovieStagedCurve,
      // The staged curve supplies both the value and its rate to the target.
      error,
      error,
    );
  }

  /** Write one step, and tell when a curve cannot hold it as finely as is asked. */
  function reach<Pieces extends object>(
    greatest: number,
    wanted: number,
    write: (error: number) => Pieces | number,
  ): Pieces | null {
    const { pieces, tolerance: kept } = reachPieces(wanted, greatest, write);
    if (pieces === null || kept > wanted)
      findings.push(tellAddition(statement, {
        kind: "range", value: kept, expected: `At most ${MOST_PIECES} pieces in one curve`,
        reason: pieces === null
          ? "The addition changes too quickly over its seconds to fit one curve, so it is left out."
          : `Within the tolerance the addition takes more pieces than that. It is laid with ${kept / wanted} times the error.`,
        fix: "State a lower frequency, a longer period, a shorter interval or a greater tolerance.",
      }));
    return pieces;
  }
}
