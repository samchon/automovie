import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";

/** Some numbers at one second. */
interface INumbers {
  readonly values: Float64Array;

  /** Their change per second. */
  readonly rates: Float64Array;
}

/** Halvings of one piece after which a movement counts as none that a curve can follow. */
const HALVINGS: number = 16;

/** Pieces that cannot follow their movement, after which every other one is taken as it is. */
const UNMET: number = 16;

/** Where a piece is compared, as shares of it. An error that is even or odd about the middle shows at one of them. */
const LOOKS: readonly number[] = [1 / 2, 1 / 4];

/**
 * Write a movement that is known at every second as one curve.
 *
 * Each piece has the value and the rate of the movement at both ends. It is halved until the
 * movement between them is met within the tolerance, so a quiet movement costs few readings.
 * One that no curve can follow is written as near as the halvings bring it, and is told once.
 *
 * @param props.seconds Seconds at which the movement may bend, rising, with its begin and end.
 * @param props.read Reads it. At a second at which it bends both sides are asked.
 * @param props.tolerance Greatest error of each component.
 * @param props.rate Greatest error of the change of each component per second. Absent, only the values are compared.
 * @param props.name What moves, for a finding.
 * @param props.tell Takes a finding without a place.
 */
export function fitCurve(props: {
  readonly kind: IAutoMovieStagedCurve["kind"];
  readonly seconds: readonly number[];
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<INumbers>;
  readonly tolerance: number;
  readonly rate?: number;
  readonly name: string;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { kind, seconds, read, tolerance, rate = Infinity, name } = props;
  const width: IAutoMovieStagedCurve["width"] = kind === "scalar"
    ? 1
    : kind === "place"
      ? 3
      : 4;
  const times: number[] = [seconds[0]!];
  const coefficients: number[] = [];
  const ends: Float64Array[] = [];
  let unmet: number = 0;

  const lay = (
    start: number,
    end: number,
    from: INumbers,
    to: INumbers,
    depth: number,
  ): IAutoMovieStagingResult<null> => {
    const piece: Float64Array = new Float64Array(4 * width);
    for (let c: number = 0; c < width; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        piece, 4 * c, end - start, from.values[c]!, from.rates[c]!, to.values[c]!, to.rates[c]!,
      );
    const looks: INumbers[] = [];
    for (const share of LOOKS) {
      const one: IAutoMovieStagingResult<INumbers> = read(
        start + share * (end - start),
        "right",
      );
      if (!one.success) return one;
      looks.push(nearSide(kind, one.value, from.values));
    }
    const isMet: boolean = looks.every(({ values, rates }, look) => {
      const second: number = LOOKS[look]! * (end - start);
      return values.every(
        (value, c) =>
          Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * c, second) - value) <= tolerance &&
          (rate === Infinity || Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * c, second) - rates[c]!) <= rate),
      );
    });
    if (isMet || depth === HALVINGS || unmet === UNMET) {
      if (!isMet && unmet < UNMET && ++unmet === 1)
        props.tell(
          stagingFinding({
            kind: "undecided",
            segments: [],
            value: (start + end) / 2,
            expected: "A movement without a jump",
            reason: `${name} could not be followed by a curve near ${(start + end) / 2} s. The nearest curve is played.`,
            fix: "Begin or end a statement at the second at which it changes its course.",
          }),
        );
      times.push(end);
      coefficients.push(...piece);
      ends.push(to.values);
      return { success: true, value: null };
    }
    const middle: number = (start + end) / 2;
    const first: IAutoMovieStagingResult<null> = lay(
      start,
      middle,
      from,
      looks[0]!,
      depth + 1,
    );
    return first.success
      ? lay(
          middle,
          end,
          looks[0]!,
          nearSide(kind, to, looks[0]!.values),
          depth + 1,
        )
      : first;
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const [start, end]: readonly [number, number] = [
      seconds[index - 1]!,
      seconds[index]!,
    ];
    const from: IAutoMovieStagingResult<INumbers> = read(start, "right");
    if (!from.success) return from;
    const to: IAutoMovieStagingResult<INumbers> = read(end, "left");
    if (!to.success) return to;
    const begin: INumbers = nearSide(
      kind,
      from.value,
      ends.at(-1) ?? from.value.values,
    );
    const laid: IAutoMovieStagingResult<null> = lay(
      start,
      end,
      begin,
      nearSide(kind, to.value, begin.values),
      0,
    );
    if (!laid.success) return laid;
  }
  return {
    success: true,
    value: {
      kind,
      width,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
  };
}

/** Write an attitude on the side of another one, since both signs of all four numbers are one. */
function nearSide(
  kind: IAutoMovieStagedCurve["kind"],
  one: INumbers,
  other: Float64Array,
): INumbers {
  if (
    kind !== "attitude" ||
    one.values.reduce((sum, value, c) => sum + value * other[c]!, 0) >= 0
  )
    return one;
  return {
    values: one.values.map((value) => -value),
    rates: one.rates.map((rate) => -rate),
  };
}
