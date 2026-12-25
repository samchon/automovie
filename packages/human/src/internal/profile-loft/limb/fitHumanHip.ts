import type { HumanHipSizes } from "./HumanHipSizes";
import type { IHumanHipFit } from "./IHumanHipFit";

/**
 * Find the trunk and the thighs that have a person's hip together: the tape round
 * all three, the breadth and the depth over the buttocks.
 *
 * The hip joints keep their distance whatever the girth is, so the three measures
 * follow no share of it. Broyden's method finds the girth, the ratio and the
 * squareness of the sections. Where no such hip has all three, the tape stands and
 * the sections keep the shape of the form. Where no body between the joints has the
 * tape either, the nearest one stands.
 *
 * @param asked The person's hip, in millimetres.
 * @param draw Reads the hip of the body that is drawn.
 * @param miss Told of the tape that the nearest body has.
 */
export function fitHumanHip(asked: HumanHipSizes, draw: (fit: IHumanHipFit) => HumanHipSizes, miss?: (drawn: number) => void): IHumanHipFit {
  return fitAll(asked, draw) ?? { ...FORM, girth: fitTape(asked[0], (girth) => draw({ ...FORM, girth })[0], miss) };
}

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
const RATIO: readonly [number, number] = [0.7, 1.4];
const SQUARE: number = 0.2;

type IFit = readonly [girth: number, ratio: number, square: number];

function fitAll(asked: HumanHipSizes, draw: (fit: IHumanHipFit) => HumanHipSizes): IHumanHipFit | null {
  const read = ([girth, ratio, square]: IFit): IFit => {
    const drawn: HumanHipSizes = draw({ girth, ratio, square });
    return [drawn[0] - asked[0], drawn[1] - asked[1], drawn[2] - asked[2]];
  };
  let at: IFit = [asked[0], FORM.ratio, FORM.square];
  let off: IFit = read(at);
  // Columns: how the three measures move with each step.
  const slopes: number[][] = STEPS.map((step, k) => {
    const moved: IFit = read(at.map((value, i) => (i === k ? value + step : value)) as [number, number, number]);
    return moved.map((value, i) => value - off[i]!);
  });
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(off[0]) <= TAPE && Math.abs(off[1]) <= CALLIPER && Math.abs(off[2]) <= CALLIPER) return { girth: at[0], ratio: at[1], square: at[2] };
    const step: readonly number[] | null = solve(slopes, off);
    if (!step) return null;
    let scale: number = 1;
    let next: IFit | null = null;
    while (scale >= LEAST_STEP) {
      const candidate: IFit = at.map((value, k) => value - scale * step[k]! * STEPS[k]!) as [number, number, number];
      if (candidate[0] > 0 && candidate[1] >= RATIO[0] && candidate[1] <= RATIO[1] && Math.abs(candidate[2]) <= SQUARE) {
        next = candidate;
        break;
      }
      scale /= 2;
    }
    if (!next) return null;
    const now: IFit = read(next);
    const delta: readonly number[] = step.map((value) => scale * value);
    const size: number = delta.reduce((sum, value) => sum + value * value, 0);
    if (size === 0) return null;
    // Along the step the slopes take what was read, and across it they stay.
    slopes.forEach((column, k) => column.forEach((_, i) => {
      column[i]! -= (now[i]! - (1 - scale) * off[i]!) * delta[k]! / size;
    }));
    [at, off] = [next, now];
  }
  return null;
}

/** Shares of three columns that sum up to a vector, by Cramer's rule. None where the columns lie in one plane. */
function solve([a, b, c]: readonly number[][], v: readonly number[]): readonly number[] | null {
  const size = (p: readonly number[], q: readonly number[], r: readonly number[]): number =>
    p[0]! * (q[1]! * r[2]! - q[2]! * r[1]!) - p[1]! * (q[0]! * r[2]! - q[2]! * r[0]!) + p[2]! * (q[0]! * r[1]! - q[1]! * r[0]!);
  const whole: number = size(a!, b!, c!);
  if (whole === 0) return null;
  return [size(v, b!, c!) / whole, size(a!, v, c!) / whole, size(a!, b!, v) / whole];
}

/** The secant method finds the girth for the tape alone. */
function fitTape(
  hip: number,
  tape: (girth: number) => number,
  miss?: (drawn: number) => void,
): number {
  let [last, error]: [number, number] = [hip, tape(hip) - hip];
  let girth: number = hip - error;
  let [best, least]: [number, number] = [last, error];
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(error) <= TAPE) return last;
    const now: number = tape(girth) - hip;
    const slope: number = (now - error) / (girth - last);
    [last, error] = [girth, now];
    if (Math.abs(error) < Math.abs(least)) [best, least] = [last, error];
    // Two rounds at one girth leave no slope.
    if (slope <= 0 || Number.isNaN(slope)) break;
    girth -= now / slope;
  }
  if (Math.abs(least) > TAPE) miss?.(hip + least);
  return best;
}
