import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieRigRange } from "@automovie/interface";

import { monomialControls } from "../motion-measuring/monomialControls";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { fillCells } from "./fillCells";
import { readCells } from "./readCells";
import { restartCubic } from "./restartCubic";

/** Above the rounding of a square of a cubic and of its halvings. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Find where the two swings of a ball go beyond a quarter of an ellipse between each pair of
 * their half-angles, each widened by the allowance.
 *
 * The sum of the squares of both shares is 1 on the border. How far a swing goes beyond is told
 * from the border of the half-angles as they are stated. Between the seconds at which a
 * part changes its side it is one polynomial of degree 6, and that lies between its control
 * values. They come nearer to it with the square of the length, so few halvings tell a touch
 * of the border from a passage. Where a passage lies between two seconds no farther apart
 * than the shortest part, the time between them counts as beyond.
 *
 * @param stretch The first and the second swing.
 */
export function swingFaults(
  { start, seconds, curves }: IJointStretch,
  { ranges, allowance, shortest }: ISwingBounds,
): readonly IFault[] {
  const swings: readonly Float64Array[] = curves.slice(0, 2);
  const faults: IFault[] = [];
  const valueAt = (second: number): number[] => swings.map(
    (one: Float64Array): number =>
      AutoMovieGeometryCubicPieceOperations.cubicValue(one, 0, second),
  );
  /** The half-angle to a side as it is stated, 0 where there is no room. */
  const halfOf = (side: number, slot: number): number => Math.max(
    0,
    side < 0 ? -ranges[slot]!.least : ranges[slot]!.most,
  );
  /** The sum of the squares at a second, and how far both swings lie beyond the border there as a count of allowances. */
  const missAt = (
    second: number,
  ): { readonly size: number; readonly weight: number } => {
    const values: readonly number[] = valueAt(second);
    const size: number = values.reduce(
      (sum: number, one: number, slot: number): number => {
        const half: number = halfOf(one, slot);
        const share: number = half > 0 ? one / half : 0;
        return sum + share * share;
      },
      0,
    );
    return {
      size,
      weight: size > 1
        ? (AutoMovieGeometryMath.hypot(values[0]!, values[1]!) * (1 - 1 / Math.sqrt(size))) / allowance
        : 0,
    };
  };
  const blame = (
    from: number,
    to: number,
    controls: readonly number[],
  ): void => {
    const [at]: readonly [number, number] = summit(
      from,
      to,
      controls,
      shortest,
    );
    const absolute = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: to }, start);
    const peak = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: at, end: at }, start);
    let worst: number | null = null;
    let best = 1 + ROUNDING;
    // The summit may project outside this quadrant or onto a range
    // violation. Recheck both its neighbours and the inner endpoints.
    for (const second of new Set([
      AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: from }, start).end,
      peak.start, peak.end,
      AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: to, end: to }, start).start,
    ])) {
      const local = second - start;
      if (local < from || local > to) continue;
      const values = valueAt(local);
      if (values.some((value, i) =>
        value < ranges[i]!.least - allowance || value > ranges[i]!.most + allowance)) continue;
      const size = values.reduce((sum, value, i) => {
        const half = halfOf(value, i);
        const share = half > 0 ? value / (half + allowance) : 0;
        return sum + share * share;
      }, 0);
      if (size > best || (size === best && worst !== null && second < worst)) {
        worst = second;
        best = size;
      }
    }
    const { size, weight } = missAt(worst === null ? at : worst - start);
    const found = { interval: absolute, worst, weight };
    faults.push({
      ...found,
      remains: { value: size - 1, unit: "share" },
      cells: readCells(
        found,
        (second: number): number => missAt(Math.min(Math.max(second - start, from), to)).weight,
      ),
    });
  };
  const search = (
    from: number,
    to: number,
    controls: readonly number[],
  ): void => {
    if (controls.every((one: number): boolean => one <= 1 + ROUNDING)) return;
    const middle: number = from + (to - from) / 2;
    const beyond: boolean = Math.max(controls[0]!, controls.at(-1)!) >
      1 + ROUNDING;
    const whole: boolean = controls.every(
      (one: number): boolean => one > 1 + ROUNDING,
    );
    if (
      whole ||
      (beyond &&
      to - from <= shortest) ||
      middle <= from ||
      middle >= to
    )
      return blame(from, to, controls);
    const [left, right] = AutoMovieGeometryBernsteinSubdivision64.splitS(
      controls,
      0.5,
    );
    search(from, middle, left);
    search(middle, to, right);
  };

  const levels = (one: Float64Array, slot: number): number[] =>
    [0, ranges[slot]!.least - allowance, ranges[slot]!.most + allowance].flatMap(
      (level: number): number[] =>
        level === -Infinity || level === Infinity
          ? []
          : AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(one, seconds, level).interior.flatMap((root) => [root.start, root.end]),
    );
  const cuts: readonly number[] = [
    0,
    ...swings.flatMap(levels).sort((a: number, b: number): number => a - b),
    seconds,
  ];
  for (let index: number = 1; index < cuts.length; ++index) {
    const [from, to]: readonly [number, number] = [
      cuts[index - 1]!,
      cuts[index]!,
    ];
    if (from === to && seconds > 0) continue;
    const middle: number = from + (to - from) / 2;
    if (from < to && (middle <= from || middle >= to)) {
      // There is no readable interior point to choose a quadrant. Each
      // half-angle gives a monotone square on its side of the origin.
      const upper: number = swings.reduce((total, curve, slot) => {
        const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(
          restartCubic(curve, from), 0, to - from,
        );
        const square = (value: number): number => {
          const half: number = halfOf(value, slot);
          const share: number = half > 0 ? value / (half + allowance) : 0;
          return share * share;
        };
        return total + Math.max(square(min), square(max));
      }, 0);
      if (upper > 1 + ROUNDING) {
        const interval = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot({ start: from, end: to }, start);
        faults.push({
          interval, worst: null, weight: 0, remains: { value: 0, unit: "share" },
          cells: fillCells(interval, () => 0),
        });
      }
      continue;
    }
    const sides: readonly number[] = valueAt(middle);
    // A swing that leaves its own range alone is named by that range already.
    if (
      sides.some(
      (side: number, slot: number): boolean => side < ranges[slot]!.least - allowance || side > ranges[slot]!.most + allowance,
    )
    ) continue;
    const squares: readonly (readonly number[])[] = swings.map((
      one: Float64Array,
      slot: number,
    ): readonly number[] => {
      const half: number = halfOf(sides[slot]!, slot);
      // Without room to a side a swing inside of its range stands at 0.
      const share: readonly number[] = monomialControls(restartCubic(one, from), to - from).map((
        value: number,
      ): number => (half > 0 ? value / (half + allowance) : 0));
      return AutoMovieGeometryBernsteinAlgebra64.product(share, share);
    });
    const controls: readonly number[] = AutoMovieGeometryBernsteinAlgebra64.addS(
      squares[0]!,
      squares[1]!,
    );
    if (from < to) search(from, to, controls);
    else if (controls[0]! > 1 + ROUNDING) blame(from, to, controls);
  }
  return faults;
}

/** What bounds both swings of a ball together. */
interface ISwingBounds {
  /** The range of each of them, whose sides are the half-angles. */
  readonly ranges: readonly [IAutoMovieRigRange, IAutoMovieRigRange];

  /** What a half-angle may be passed by, above 0, degrees. A miss of this size counts as one. */
  readonly allowance: number;

  /** Length below which a part is not cut any more, seconds. */
  readonly shortest: number;
}

/** Go down to the greatest value of a part by the half that can hold it. Give its second and the value there. */
function summit(
  from: number,
  to: number,
  controls: readonly number[],
  shortest: number,
): readonly [second: number, value: number] {
  const [first, last]: readonly [number, number] = [
    controls[0]!,
    controls.at(-1)!,
  ];
  const best: readonly [number, number] = first >= last
    ? [from, first]
    : [to, last];
  const middle: number = (from + to) / 2;
  if (to - from <= shortest || middle <= from || middle >= to) return best;
  const [left, right] = AutoMovieGeometryBernsteinSubdivision64.splitS(
    controls,
    0.5,
  );
  const inner: readonly [number, number] =
    Math.max(...left) >= Math.max(...right)
      ? summit(from, middle, left, shortest)
      : summit(middle, to, right, shortest);
  return inner[1] > best[1] ? inner : best;
}
