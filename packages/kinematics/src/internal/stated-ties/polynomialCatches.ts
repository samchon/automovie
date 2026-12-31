import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { cubicLevels } from "../least-work/cubicLevels";
import { cutSeconds } from "../least-work/cutSeconds";
import { isStill } from "../staged-motion/isStill";
import type { IStatedTie } from "./IStatedTie";
import { levelsBetween } from "./levelsBetween";
import type { tieCuts } from "./tieCuts";

/**
 * Between knots, each joint and every translation in fixed axes is cubic.
 * A table splits that cubic at its rows. Products then have degree at most
 * six, so every reversal of the slack is a root of a quintic or less.
 */
export function polynomialCatches(
  { pieces, staging }: Pick<AutoMovieKinematicsBaseChecking.IProps, "pieces" | "staging">,
  { members, rig }: IStatedTie,
  interval: IAutoMovieMotionInterval,
  limit: number,
  ordinary: ReturnType<typeof tieCuts>,
  read: (at: number, side: AutoMovieCompilerSide, around: null) => Float64Array | string,
): ReturnType<typeof tieCuts> | null {
  const law = rig.couplings[0]!;
  if (law.type !== "sum" || !law.oneWay) return null;
  const fixed = new Set<number>();
  const joints = new Map<number, Set<number>>();
  for (const member of members) {
    if (member.type === "coordinate") {
      const { body, coordinates } = member.use;
      let own = joints.get(body);
      if (!own) {
        own = new Set();
        joints.set(body, own);
      }
      for (const coordinate of coordinates) own.add(coordinate);
    } else {
      const relation = staging.statements[member.relation]!;
      if (member.direction >= 3 || relation.statement.type !== "relation" ||
          relation.statement.meet !== "frames") return null;
      for (const frame of relation.frames) {
        if (frame.type !== "fixed") return null;
        if (frame.body >= 0) fixed.add(frame.body);
      }
    }
  }
  const knots = new Set(ordinary.knots);
  const cuts = new Set(ordinary.cuts);
  const constant = (curve: IAutoMovieStagedCurve | null) =>
    !curve || (!curve.repeats && isStill(curve.coefficients, curve.width));
  for (const piece of pieces) {
    const translates = fixed.has(piece.body);
    const own = joints.get(piece.body);
    if (!translates && !own) continue;
    const start = Math.max(piece.interval.start, interval.start);
    const end = Math.min(piece.interval.end, interval.end);
    if (start >= limit || end <= start) continue;
    if (translates && (piece.holder >= 0 || piece.parted?.length ||
        !constant(piece.attitude) || !piece.coordinates.every(constant))) return null;
    const curves: (IAutoMovieStagedCurve | null)[] = own ? [...own].map((i) => piece.coordinates[i]!) : [];
    if (translates) curves.push(piece.place);
    for (const at of cutSeconds(curves, { start, end }, [])) knots.add(at);
  }
  const borders = [...new Set([interval.start, ...knots, interval.end])].sort((a, b) => a - b);
  for (let i = 1; i < borders.length; ++i) {
    const start = borders[i - 1]!;
    if (start >= limit) break;
    const end = borders[i]!;
    const seconds = end - start;
    // Four distinct abscissas determine the already-proved cubics. Never
    // infer that a changing orientation is cubic from these observations.
    const a = read(start, "right", null);
    const b = read(start + seconds / 3, "right", null);
    const c = read(start + 2 * seconds / 3, "right", null);
    const d = read(end, "left", null);
    if (typeof a === "string" || typeof b === "string" ||
        typeof c === "string" || typeof d === "string") return null;
    const cubics = members.map((_, j) => {
      const first = b[j]! - a[j]!;
      const second = c[j]! - b[j]! - first;
      const third = d[j]! - c[j]! - (c[j]! - b[j]!) - second;
      return Float64Array.of(a[j]!, 3 * first - 1.5 * second + third, 4.5 * (second - third), 4.5 * third);
    });
    const split = new Set([0, 1]);
    for (const [slot, table] of (law.tables ?? []).entries()) {
      if (!table) continue;
      const cubic = cubics[law.coordinates[slot]!]!;
      const ends = [0, ...AutoMovieGeometryCubicPieceOperations.cubicTurns(cubic, 0, 0, 1), 1];
      for (let k = 1; k < ends.length; ++k) {
        const from = ends[k - 1]!;
        split.add(from);
        for (const level of levelsBetween(table, AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, from), AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, ends[k]!)))
          for (const u of cubicLevels(cubic, 1, level)) split.add(u);
      }
    }
    const spans = [...split].sort((x, y) => x - y);
    for (let k = 1; k < spans.length; ++k) {
      const lo = spans[k - 1]!;
      const hi = spans[k]!;
      if (lo > 0) cuts.add(start + lo * seconds);
      const derivative = slopeOf(law, cubics, (lo + hi) / 2);
      for (const u of AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial(derivative))
        if (lo < u && u < hi) cuts.add(start + u * seconds);
    }
  }
  for (const knot of knots) cuts.add(knot);
  return { knots, pawl: law, cuts: [...cuts]
    .filter((at) => interval.start < at && at < interval.end)
    .sort((a, b) => a - b) };
}

/** Differentiate the sum on the row containing the interior argument. */
function slopeOf(
  law: IAutoMovieResolvedRig.ISum,
  cubics: readonly Float64Array[],
  inside: number,
): number[] {
  const sum = new Array<number>(7).fill(0);
  for (const [slot, member] of law.coordinates.entries()) {
    const term = cubics[member]!.slice();
    const table = law.tables?.[slot];
    if (table) {
      const at = AutoMovieGeometryCubicPieceOperations.cubicValue(term, 0, inside);
      const row = AutoMovieGeometryRigRoomOperations.sumOf({
        ...law, coordinates: Int32Array.of(0), factors: Float64Array.of(1),
        tables: [table], times: undefined,
      }, [at]);
      const slope = row.slopes[0]!.growing;
      term[0] = row.value + slope * (term[0]! - at);
      for (let j = 1; j < 4; ++j) term[j]! *= slope;
    }
    const other = law.times?.[slot] ?? -1;
    const by = other < 0 ? [1] : cubics[other]!;
    for (let j = 0; j < term.length; ++j)
      for (let k = 0; k < by.length; ++k)
        sum[j + k]! += law.factors[slot]! * term[j]! * by[k]!;
  }
  return sum.slice(1).map((value, i) => (i + 1) * value);
}
