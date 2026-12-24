import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieRigRange } from "@automovie/interface";

import { monomialControls } from "../motion-measuring/monomialControls";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { cubicLevels } from "./cubicLevels";
import { restartCubic } from "./restartCubic";

/** Above the rounding of a square of a cubic and of its halvings. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/** What bounds both swings of a ball together. */
interface ISwingBounds {
  /** The range of each of them, whose sides are the half-angles. */
  readonly ranges: readonly [IAutoMovieRigRange, IAutoMovieRigRange];

  /** The miss that counts as one, degrees. */
  readonly scale: number;

  /** Length below which a part is not cut any more, seconds. */
  readonly shortest: number;
}

/** What was found in one stretch. */
interface ISwingFaults {
  readonly faults: readonly IFault[];

  /** Times in which one swing alone leaves its own range, which names that miss already. */
  readonly elsewhere: readonly IAutoMovieMotionInterval[];
}

/**
 * Find where the two swings of a ball go beyond a quarter of an ellipse between each pair of
 * their half-angles.
 *
 * The sum of the squares of both shares is 1 on the border. Between the seconds at which a
 * part changes its side it is one polynomial of degree 6, and that lies between its control
 * values. They come nearer to it with the square of the length, so few halvings tell a touch
 * of the border from a passage. Where a passage lies between two seconds no farther apart
 * than the shortest part, the time between them counts as beyond.
 *
 * @param stretch The first and the second swing.
 */
export function swingFaults({ start, seconds, curves }: IJointStretch, { ranges, scale, shortest }: ISwingBounds): ISwingFaults {
  const swings: readonly Float64Array[] = curves.slice(0, 2);
  const faults: IFault[] = [];
  const elsewhere: IAutoMovieMotionInterval[] = [];
  const valueAt = (second: number): number[] => swings.map((one: Float64Array): number => AutoMovieGeometryCubicPieceOperations.cubicValue(one, 0, second));
  const blame = (from: number, to: number, controls: readonly number[]): void => {
    const [at, size]: readonly [number, number] = summit(from, to, controls, shortest);
    const away: number = Math.hypot(...valueAt(at)) * (1 - 1 / Math.sqrt(size));
    faults.push({ interval: { start: start + from, end: start + to }, worst: start + at, remains: { value: size - 1, unit: "share" }, weight: away / scale });
  };
  const search = (from: number, to: number, controls: readonly number[]): void => {
    if (controls.every((one: number): boolean => one <= 1 + ROUNDING)) return;
    const middle: number = (from + to) / 2;
    const beyond: boolean = Math.max(controls[0]!, controls.at(-1)!) > 1 + ROUNDING;
    const whole: boolean = controls.every((one: number): boolean => one > 1 + ROUNDING);
    if (whole || (beyond && to - from <= shortest) || middle <= from || middle >= to) return blame(from, to, controls);
    const [left, right] = AutoMovieGeometryBernsteinSubdivision64.splitS(controls, 0.5);
    search(from, middle, left);
    search(middle, to, right);
  };

  const levels = (one: Float64Array, slot: number): number[] =>
    [0, ranges[slot]!.least, ranges[slot]!.most].filter((level: number): boolean => Math.abs(level) < Infinity).flatMap((level: number): number[] => cubicLevels(one, seconds, level));
  const cuts: readonly number[] = [0, ...swings.flatMap(levels).sort((a: number, b: number): number => a - b), seconds];
  for (let index: number = 1; index < cuts.length; ++index) {
    const [from, to]: readonly [number, number] = [cuts[index - 1]!, cuts[index]!];
    if (from === to && seconds > 0) continue;
    const sides: readonly number[] = valueAt((from + to) / 2);
    if (sides.some((side: number, slot: number): boolean => side < ranges[slot]!.least || side > ranges[slot]!.most)) {
      elsewhere.push({ start: start + from, end: start + to });
      continue;
    }
    const squares: readonly (readonly number[])[] = swings.map((one: Float64Array, slot: number): readonly number[] => {
      const { least, most } = ranges[slot]!;
      const half: number = sides[slot]! < 0 ? -least : most;
      // Without room to a side a swing inside of its range stands at 0.
      const share: readonly number[] = monomialControls(restartCubic(one, from), to - from).map((value: number): number => (half > 0 ? value / half : 0));
      return AutoMovieGeometryBernsteinAlgebra64.product(share, share);
    });
    const controls: readonly number[] = AutoMovieGeometryBernsteinAlgebra64.addS(squares[0]!, squares[1]!);
    if (from < to) search(from, to, controls);
    else if (controls[0]! > 1 + ROUNDING) blame(from, to, controls);
  }
  return { faults, elsewhere };
}

/** Go down to the greatest value of a part by the half that can hold it. Give its second and the value there. */
function summit(from: number, to: number, controls: readonly number[], shortest: number): readonly [second: number, value: number] {
  const [first, last]: readonly [number, number] = [controls[0]!, controls.at(-1)!];
  const best: readonly [number, number] = first >= last ? [from, first] : [to, last];
  const middle: number = (from + to) / 2;
  if (to - from <= shortest || middle <= from || middle >= to) return best;
  const [left, right] = AutoMovieGeometryBernsteinSubdivision64.splitS(controls, 0.5);
  const inner: readonly [number, number] =
    Math.max(...left) >= Math.max(...right) ? summit(from, middle, left, shortest) : summit(middle, to, right, shortest);
  return inner[1] > best[1] ? inner : best;
}
