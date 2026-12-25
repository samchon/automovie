import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "../mass-leading/IMassState";

/** Halvings of one piece after which no curve is found. */
const HALVINGS: number = 16;

/** Pieces without a curve that is near enough, after which every other one is taken as it is. */
const UNMET: number = 16;

/** Where the error of a cubic through four equal steps is greatest, as shares of the piece. */
const LOOKS: readonly number[] = [
  (3 - Math.sqrt(5)) / 6,
  (3 + Math.sqrt(5)) / 6,
];

/** Rounding of a sum over the links of a body. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Write the angular momentum of some bodies about their common centre over time.
 *
 * Its rate is what enters a balance, and nobody knows that rate at one second. So each piece
 * is the cubic through four equal steps, whose rate errs by at most 18 times its own error
 * over the length of the piece. It is halved until this error would shift the load on the
 * contacts by less than the tolerance. Where no halving brings it there, the nearest curve counts
 * and is told once.
 *
 * @param seconds Seconds at which the movement may bend, rising, with its begin and end.
 * @param read Reads the mass. At a second at which it bends both sides are asked.
 * @param fall Size of the free fall, metres per second squared.
 * @param tolerance Greatest shift of the load, metres.
 * @param tell Takes a finding without a place.
 */
export function fitTurning(
  seconds: readonly number[],
  read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<IMassState>,
  fall: number,
  tolerance: number,
  tell: IPasses["tell"],
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const times: number[] = [seconds[0]!];
  const coefficients: number[] = [];
  let unmet: number = 0;

  const lay = (
    start: number,
    end: number,
    depth: number,
  ): IAutoMovieStagingResult<null> => {
    const length: number = end - start;
    const states: IMassState[] = [];
    for (const share of [0, 1 / 3, 2 / 3, 1, ...LOOKS]) {
      const one: IAutoMovieStagingResult<IMassState> = read(
        share === 1 ? end : start + share * length,
        share === 1 ? "left" : "right",
      );
      if (!one.success) return one;
      states.push(one.value);
    }
    const [a, b, c, d, ...looks] = states as [IMassState, IMassState, IMassState, IMassState, IMassState, IMassState];
    const piece: number[] = (["x", "y", "z"] as const).flatMap((axis) =>
      throughFour(
        a.turning[axis],
        b.turning[axis],
        c.turning[axis],
        d.turning[axis],
        length,
      ),
    );
    // Without weight the load is as great as the change of the movement asks.
    const pull: number =
      fall +
        AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(d.velocity, a.velocity)) / length;
    const isMet: boolean = looks.every(({ turning, mass }, look) => {
      const u: number = LOOKS[look]! * length;
      const at = (axis: number): number =>
        piece[4 * axis]! + u * (piece[4 * axis + 1]! + u * (piece[4 * axis + 2]! + u * piece[4 * axis + 3]!));
      const missed: IAutoMovieVector3 = { x: at(0) - turning.x, y: at(1) - turning.y, z: at(2) - turning.z };
      return (
        (18 * AutoMovieGeometryVector3.length(missed)) / length <= mass * pull * tolerance ||
        AutoMovieGeometryVector3.length(missed) <= ROUNDING * Math.max(...states.map((
          one,
        ) => AutoMovieGeometryVector3.length(one.turning)))
      );
    });
    if (isMet || depth === HALVINGS || unmet === UNMET) {
      if (!isMet && unmet < UNMET && ++unmet === 1)
        tell(
          stagingFinding({
            kind: "undecided",
            segments: [],
            value: (start + end) / 2,
            expected: "A turning of the bodies without a jump",
            reason: `The angular momentum of the bodies could not be followed near ${(start + end) / 2} s. The nearest curve counts.`,
            fix: "Give the movement of the joints there more time.",
          }),
        );
      times.push(end);
      coefficients.push(...piece);
      return { success: true, value: null };
    }
    const middle: number = (start + end) / 2;
    const first: IAutoMovieStagingResult<null> = lay(start, middle, depth + 1);
    return first.success ? lay(middle, end, depth + 1) : first;
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const laid: IAutoMovieStagingResult<null> = lay(
      seconds[index - 1]!,
      seconds[index]!,
      0,
    );
    if (!laid.success) return laid;
  }
  return {
    success: true,
    value: {
      kind: "place",
      width: 3,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
  };
}

/** The cubic through four values at equal steps over a length, the lowest power first. */
function throughFour(
  a: number,
  b: number,
  c: number,
  d: number,
  length: number,
): readonly number[] {
  return [
    a,
    (-11 * a + 18 * b - 9 * c + 2 * d) / (2 * length),
    (9 * (2 * a - 5 * b + 4 * c - d)) / (2 * length * length),
    (9 * (d - 3 * c + 3 * b - a)) / (2 * length * length * length),
  ];
}
