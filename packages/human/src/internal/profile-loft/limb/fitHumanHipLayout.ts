import type { HumanHipSizes } from "./HumanHipSizes";
import type { IHumanHipFit } from "./IHumanHipFit";

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TAPE: number = 0.05;
/** A breadth and a depth are read with a calliper, to half a millimetre on a hip. */
const CALLIPER: number = 0.5;
const ROUNDS: number = 30;
/** Minimum damped Broyden step share before declaring the hip box unreachable. */
const LEAST_STEP: number = 1 / 64;
/** The sections of the form as they are. */
const FORM = { ratio: 1, square: 0 } as const;
/** Steps of the girth in millimetres, the ratio and the squareness that each measure a millimetre or more of hip. */
const STEPS: IFit = [4, 0.03, 0.03];
/** A hip is no farther from the form's sections than this. */
const RATIO: readonly [number, number] = [0.55, 1.8];
const SQUARE: readonly [number, number] = [-0.25, 0.35];

type IFit = readonly [girth: number, ratio: number, square: number];

interface ICandidate<T> {
  readonly at: IFit;
  readonly sizes: HumanHipSizes;
  readonly off: IFit;
  readonly value: T;
}

/**
 * Find the trunk and the thighs that have a person's hip together and return the
 * winning candidate's fit, measured sizes, and constructed layout without rebuilding
 * the accepted hip a second time.
 *
 * Reuses the initial `FORM` evaluation when falling back to the tape-only secant
 * search, and carries the best secant candidate directly.
 *
 * @param asked The person's hip, in millimetres.
 * @param evaluate Builds and reads one candidate hip layout.
 * @param miss Told of the tape that the nearest body has.
 */
export function fitHumanHipLayout<T>(
  asked: HumanHipSizes,
  evaluate: (fit: IHumanHipFit) => { readonly sizes: HumanHipSizes; readonly value: T },
  miss?: (drawn: number) => void,
): { readonly fit: IHumanHipFit; readonly sizes: HumanHipSizes; readonly value: T } {
  const read = (at: IFit): ICandidate<T> => {
    const { sizes, value } = evaluate({ girth: at[0], ratio: at[1], square: at[2] });
    return {
      at,
      sizes,
      off: [sizes[0] - asked[0], sizes[1] - asked[1], sizes[2] - asked[2]],
      value,
    };
  };
  const initial: ICandidate<T> = read([asked[0], FORM.ratio, FORM.square]);
  const solved: ICandidate<T> = fitAll(initial, read) ?? fitTape(asked[0], initial, read, miss);
  return {
    fit: { girth: solved.at[0], ratio: solved.at[1], square: solved.at[2] },
    sizes: solved.sizes,
    value: solved.value,
  };
}

function fitAll<T>(
  initial: ICandidate<T>,
  read: (at: IFit) => ICandidate<T>,
): ICandidate<T> | null {
  let current: ICandidate<T> = initial;
  if (converged(current.off)) return current;
  // Columns: how the three measures move with each step.
  const slopes: number[][] = STEPS.map((step, k) => {
    const moved: ICandidate<T> = read(
      current.at.map((value, i) => (i === k ? value + step : value)) as [number, number, number],
    );
    return moved.off.map((value, i) => value - current.off[i]!);
  });
  const score = (off: IFit): number => Math.max(Math.abs(off[0]) / TAPE, Math.abs(off[1]) / CALLIPER, Math.abs(off[2]) / CALLIPER);
  const initialScore: number = score(current.off);
  let bestCandidate: ICandidate<T> = current;
  let bestScore: number = initialScore;
  let currentScore: number = initialScore;
  let stagnant: number = 0;
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (converged(current.off)) return current;
    const step: readonly number[] | null = solve(slopes, current.off);
    if (!step) return null;
    let scale: number = 1;
    let next: ICandidate<T> | null = null;
    let nextScore: number = Infinity;
    let fallback: ICandidate<T> | null = null;
    let fallbackScale: number = 0;
    let fallbackScore: number = Infinity;
    while (scale >= LEAST_STEP) {
      const candidate: IFit = current.at.map((value, k) => value - scale * step[k]! * STEPS[k]!) as [number, number, number];
      if (candidate[0] > 0 && candidate[1] >= RATIO[0] && candidate[1] <= RATIO[1] && candidate[2] >= SQUARE[0] && candidate[2] <= SQUARE[1]) {
        const tried: ICandidate<T> = read(candidate);
        const triedScore: number = score(tried.off);
        if (triedScore < fallbackScore) {
          fallback = tried;
          fallbackScale = scale;
          fallbackScore = triedScore;
        }
        if (triedScore < currentScore) {
          next = tried;
          nextScore = triedScore;
          break;
        }
      }
      scale /= 2;
    }
    if (!next) {
      if (!fallback) return null;
      next = fallback;
      scale = fallbackScale;
      nextScore = fallbackScore;
    }
    const delta: readonly number[] = step.map((value) => scale * value);
    const size: number = delta.reduce((sum, value) => sum + value * value, 0);
    if (size === 0) return null;
    // Along the step the slopes take what was read, and across it they stay.
    slopes.forEach((column, k) => column.forEach((_, i) => {
      column[i]! -= (next.off[i]! - (1 - scale) * current.off[i]!) * delta[k]! / size;
    }));
    current = next;
    currentScore = nextScore;
    if (nextScore < bestScore) {
      const improved: boolean = nextScore < bestScore * 0.99;
      bestCandidate = current;
      bestScore = nextScore;
      stagnant = improved ? 0 : stagnant + 1;
    } else {
      ++stagnant;
    }
    if (stagnant >= 6) {
      return isAdmissible(bestCandidate, bestScore, initialScore) ? bestCandidate : null;
    }
  }
  return converged(current.off)
    ? current
    : (isAdmissible(bestCandidate, bestScore, initialScore) ? bestCandidate : null);
}

/** An improved multivariate fit that satisfies the hip tape and lands near the requested callipers. */
function isAdmissible<T>(candidate: ICandidate<T>, bestScore: number, initialScore: number): boolean {
  return bestScore < initialScore &&
    Math.abs(candidate.off[0]) < CALLIPER &&
    Math.max(Math.abs(candidate.off[1]), Math.abs(candidate.off[2])) <= 5;
}

function converged(off: IFit): boolean {
  return Math.abs(off[0]) <= TAPE && Math.abs(off[1]) <= CALLIPER && Math.abs(off[2]) <= CALLIPER;
}

/** Shares of three columns that sum up to a vector, by Cramer's rule. None where the columns lie in one plane. */
function solve([a, b, c]: readonly number[][], v: readonly number[]): readonly number[] | null {
  const size = (p: readonly number[], q: readonly number[], r: readonly number[]): number =>
    p[0]! * (q[1]! * r[2]! - q[2]! * r[1]!) - p[1]! * (q[0]! * r[2]! - q[2]! * r[0]!) + p[2]! * (q[0]! * r[1]! - q[1]! * r[0]!);
  const whole: number = size(a!, b!, c!);
  if (whole === 0) return null;
  return [size(v, b!, c!) / whole, size(a!, v, c!) / whole, size(a!, b!, v) / whole];
}

/** The secant method finds the girth for the tape alone, starting from the initial `FORM` evaluation. */
function fitTape<T>(
  hip: number,
  initial: ICandidate<T>,
  read: (at: IFit) => ICandidate<T>,
  miss?: (drawn: number) => void,
): ICandidate<T> {
  let last: ICandidate<T> = initial;
  let error: number = initial.off[0];
  let girth: number = hip - error;
  let best: ICandidate<T> = last;
  let least: number = error;
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(error) <= TAPE) return last;
    const next: ICandidate<T> = read([girth, FORM.ratio, FORM.square]);
    const now: number = next.off[0];
    const slope: number = (now - error) / (girth - last.at[0]);
    last = next;
    error = now;
    if (Math.abs(error) < Math.abs(least)) {
      best = last;
      least = error;
    }
    // Two rounds at one girth leave no slope.
    if (slope <= 0 || Number.isNaN(slope)) break;
    girth -= now / slope;
  }
  if (Math.abs(least) > TAPE) miss?.(hip + least);
  return best;
}
