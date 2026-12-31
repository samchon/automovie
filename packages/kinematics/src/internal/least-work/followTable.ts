import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { curveEnd } from "../staged-motion/curveEnd";
import { rowPlane } from "../staging-reporting/rowPlane";
import { curveStretch } from "./curveStretch";
import { firstTableRow } from "./firstTableRow";
import type { prepareTablePieces } from "./prepareTablePieces";
import { roundCorners } from "./roundCorners";
import { tableCubic } from "./tableCubic";

const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
const { encloseCubicLevel, projectCubicRoot } = AutoMovieGeometryExactPolynomialsOperations;
const { overflowsBinary64 } = AutoMovieGeometryMath;

/**
 * Lay a coordinate as a table of another one, linear between its rows.
 *
 * Between two rows it is a line of a cubic, and so a cubic itself. Where the other one
 * passes a row its rate would jump, and that corner is rounded within the tolerance.
 *
 * @param rows Value of the other one and of the follower in turn.
 */
export function followTable(
  leader: IAutoMovieStagedCurve,
  rows: Float64Array,
  tolerance: number,
  interval?: IAutoMovieMotionInterval,
  crossings?: readonly (readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[])[],
  readPiece?: (start: number, duration: number) => prepareTablePieces.IPiece | undefined,
): IAutoMovieStagedCurve {
  const knots = listCurveKnots(leader, interval?.start ?? -Infinity, interval?.end ?? Infinity);
  if (interval) knots.push(interval.start, interval.end);
  const seconds: readonly number[] = [...new Set(knots)].sort((a, b) => a - b);
  if (seconds.length === 1) {
    const second: number = seconds[0]!;
    const value: number = curveStretch(leader, { start: second, end: second })!.coefficients[0]!;
    const { base, origin, slopes } = rowPlane(rows, 2, 1, value);
    return {
      kind: "scalar", width: 1, times: Float64Array.of(second, second),
      coefficients: Float64Array.of(base + slopes[0]! * (value - (origin?.[0] ?? value)), 0, 0, 0),
    };
  }
  const bridges = new Map<number, number>();
  const times: number[] = [];
  const coefficients: number[] = [];
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece - 1]!,
      seconds[piece]!,
    ];
    const duration: number = end - start;
    const shared = interval === undefined ? readPiece?.(start, duration) : undefined;
    const own: Float64Array = shared?.coefficients ?? curveStretch(leader, {
      start,
      end: start,
    })!.coefficients;
    const origin: number = own[0]!;
    const c1: number = own[1]!;
    const c2: number = own[2]!;
    const c3: number = own[3]!;
    const isConstant: boolean = c1 === 0 && c2 === 0 && c3 === 0;
    const isLinear: boolean = !isConstant && c2 === 0 && c3 === 0;
    let min: number;
    let max: number;
    if (isConstant) {
      min = 0;
      max = 0;
    } else if (isLinear) {
      const delta: number = c1 * duration;
      if (overflowsBinary64(delta)) {
        min = -Infinity;
        max = Infinity;
      } else {
        min = delta < 0 ? delta : 0;
        max = delta > 0 ? delta : 0;
      }
    } else {
      const range = cubicRange(own, 0, 0, duration, 0);
      const lo: number = range.least - origin;
      const hi: number = range.greatest - origin;
      if (overflowsBinary64(lo) || overflowsBinary64(hi)) {
        min = -Infinity;
        max = Infinity;
      } else {
        const pad: number =
          16 * Number.EPSILON * (Math.abs(origin) + Math.abs(range.least) + Math.abs(range.greatest) + 1);
        min = lo - pad;
        max = hi + pad;
      }
    }
    const firstRow: number = firstTableRow(rows, 2, origin, min);
    let row: number = firstRow;
    const prepared: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] | undefined = crossings?.[piece - 1];
    let passed: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[];
    if (isConstant || prepared !== undefined) {
      for (; row < rows.length; row += 2)
        if (rows[row]! - origin > max) break;
      passed = prepared ?? EMPTY_CROSSINGS;
    } else {
      const linearDelta: number = isLinear ? c1 * duration : 0;
      const linearEnd: number = origin + linearDelta;
      const linearSafe: boolean =
        isLinear &&
        !overflowsBinary64(linearDelta) &&
        !overflowsBinary64(linearEnd);
      const isolated: AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
      for (; row < rows.length; row += 2) {
        const level: number = rows[row]!;
        if (level - origin > max) break;
        if (linearSafe) {
          const pad: number =
            4 * Number.EPSILON * (Math.abs(origin) + Math.abs(linearDelta) + Math.abs(level));
          if (
            !overflowsBinary64(pad) &&
            (c1 > 0 ? level <= origin || level > linearEnd + pad : level >= origin || level < linearEnd - pad)
          )
            continue;
        }
        isolated.push(...(shared?.interior(level) ?? encloseCubicLevel(own, duration, level).interior));
      }
      passed = isolated;
    }
    // Keep both neighbouring rows for interpolating a value inside the hull.
    const nearby: Float64Array = rows.subarray(Math.max(0, firstRow - 2), row + 2);
    const hidden: Map<number, number> = new Map();
    const candidates = new Set<number>([start, end]);
    for (const crossing of passed) {
      const root = projectCubicRoot(crossing, start);
      const lower: number = Math.max(start, root.start);
      const upper: number = Math.min(end, root.end);
      candidates.add(lower);
      candidates.add(upper);
      if (lower < upper) hidden.set(lower, Math.max(upper, hidden.get(lower) ?? lower));
    }
    const cuts = [...candidates].sort((a, b) => a - b);
    let unresolved: number = start;
    const at = (time: number): number => tableCubic(own, time, 0, nearby, 2, 1)[0]!;
    for (let index: number = 1; index < cuts.length; ++index) {
      const left: number = cuts[index - 1]!;
      const right: number = cuts[index]!;
      const from: number = left - start;
      const to: number = right - start;
      const middle: number = from + (to - from) / 2;
      times.push(left);
      unresolved = Math.max(unresolved, hidden.get(left) ?? left);
      if (left < unresolved || middle <= from || middle >= to) {
        // A change of row has no writable knot. Preserve the two played values.
        bridges.set(left, right);
        const first: number = at(from);
        coefficients.push(first, (at(to) - first) / (right - left), 0, 0);
        continue;
      }
      coefficients.push(...tableCubic(own, from, middle - from, nearby, 2, 1));
    }
  }
  const result: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.from([...times, seconds.at(-1)!]),
    coefficients: Float64Array.from(coefficients),
  };
  const rounded = tolerance > 0 ? roundCorners(result, tolerance, bridges) : result;
  if (!leader.terminal || curveEnd(leader) !== seconds.at(-1)) return rounded;
  const value = leader.terminal[0]! +
    (leader.repeats ? (leader.repeats.count - 1) * leader.repeats.rise[0]! : 0);
  const { base, origin, slopes } = rowPlane(rows, 2, 1, value);
  return { ...rounded, terminal: Float64Array.of(base + slopes[0]! * (value - (origin?.[0] ?? value))) };
}

const EMPTY_CROSSINGS: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
