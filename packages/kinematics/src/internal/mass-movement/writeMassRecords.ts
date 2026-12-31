import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { writeMotionPiece } from "../curve-writing/writeMotionPiece";
import type { IWrench } from "../motion-measuring/IWrench";
import type { IMassLaid } from "./IMassLaid";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { appliedTerms } from "./appliedTerms";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { readInnerRate } from "./readInnerRate";
import { readVectorCurve } from "./readVectorCurve";
import { sumAppliedForces } from "./sumAppliedForces";

/**
 * Write the way of a common mass, with what all that bears it gives together.
 *
 * Between two knots the centre is one cubic for each axis and the load is sampled through degree three. The load is
 * what the change of the movement and the turning of the limbs ask for beside the weight, what is
 * applied and what others lay on the mass.
 *
 * @param burdens Force and moment about a centre that other groups lay on this one, in the world.
 * @param at Side of a merged, calculated angular momentum knot. Absent, use the recorded second.
 * @param transfers Carried records whose moving force arms enter the moment interpolation bound.
 * @param errors Largest moment error of each previously written record in this load graph, in Nm.
 */
export function writeMassRecords(
  bodies: Int32Array,
  stretches: readonly IMassStretch[],
  { seconds, read, landings, releases }: Pick<IMassLaid, "seconds" | "read" | "landings" | "releases">,
  { frame: { enter, leave }, gravity, near, tolerance, unresolvedMoment, work }:
    Pick<IMassWorld, "frame" | "gravity" | "near" | "tolerance" | "unresolvedMoment" | "work">,
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
  ) => IWrench,
  at: (second: number, side: AutoMovieCompilerSide) => number = (second) => second,
  transfers: readonly appliedTerms.ITransfer[] = [],
  errors?: Map<IAutoMovieResolvedMass, number>,
): readonly IAutoMovieResolvedMass[] {
  // Stretches and knots both come in time order. Adjacent stretches still read their
  // shared endpoint on opposite sides, even if no inner knot survives.
  let next: number = 0;
  return stretches.map((
    { begin, end, law, source, holders },
  ): IAutoMovieResolvedMass => {
    const { phase, mass, applied, inner } = source;
    // The course has already merged calculated seconds. Every remaining
    // interior knot owns both one-sided readings, even beside a phase edge.
    while (next < seconds.length && seconds[next]! <= begin) ++next;
    const firstKnot: number = next;
    while (next < seconds.length && seconds[next]! < end) ++next;
    work?.debit("operations", next - firstKnot + 1);
    let times: Float64Array = new Float64Array(next - firstKnot + 2);
    times[0] = begin;
    for (let i: number = firstKnot; i < next; ++i)
      times[i - firstKnot + 1] = seconds[i]!;
    times[times.length - 1] = end;
    let count: number = times.length - 1;
    const write = (): IAutoMovieStagedCurve => ({
      kind: "place",
      width: 3,
      times,
      coefficients: new Float64Array(12 * count),
    });
    let centre: IAutoMovieStagedCurve = write();
    let load: IAutoMovieResolvedMass.ILoad | null = law === "free"
      ? null
      : { force: write(), moment: write() };
    const cuts: number[] | null = load && (transfers.length || applied.some(({ at }) => at)) ? [begin] : null;
    const fall: number = AutoMovieGeometryVector3.length(gravity);
    let maximumError = 0;
    const edgeAccelLimit: number = 1e-4 * (fall || 1);
    const boundarySplits: {
      readonly piece: number;
      readonly mid: number;
      readonly left: Float64Array;
      readonly right: Float64Array;
    }[] = [];
    for (let piece: number = 0; piece < count; ++piece) {
      const [from, to]: readonly [number, number] = [times[piece]!, times[piece + 1]!];
      const [first, last]: readonly IMassPoint[] = [read(from, "right"), read(to, "left")].map(
        ({ place, rate }) => ({ place: leave(place), rate: leave(rate) }),
      );
      const middle: number = from + (to - from) / 2;
      let middleRate: IAutoMovieVector3 | undefined;
      const h: number = to - from;
      const isLandingEdge: boolean =
        piece === 0 && Boolean(landings?.has(from)) && !applied.length && !holders.length;
      const isReleaseEdge: boolean =
        !isLandingEdge && piece === count - 1 && Boolean(releases?.has(to)) && !applied.length && !holders.length;
      // At a smooth landing gravity and both velocities determine the
      // first cubic. Accept that representation only if the integrated
      // displacement closes on every axis. Mixing it with a fitted shear
      // on another axis can turn a finite reaction into infinite friction.
      let edgeHandled: boolean = false;
      if (isLandingEdge) {
        const single = new Float64Array(12);
        let fitsSingle: boolean = true;
        let fitsSplit: boolean = from < middle && middle < to;
        for (const [axis, name] of AXES.entries()) {
          const a = first!.place[name];
          const b = last!.place[name];
          const u = first!.rate[name];
          const v = last!.rate[name];
          const g = gravity[name];
          const cubic = ((v - u) / h - g) / (3 * h);
          const travel = h * (u + h * (g / 2 + h * cubic));
          const err = Math.abs(travel - (b - a));
          const rounding = 8 * Number.EPSILON *
            (Math.abs(a) + Math.abs(b) + h * (Math.abs(u) + Math.abs(v) + h * Math.abs(g)));
          if (err > Math.min(tolerance, rounding)) fitsSingle = false;
          if (err > tolerance || (6 * err) / (h * h) > edgeAccelLimit) fitsSplit = false;
          single.set([a, u, g / 2, cubic], 4 * axis);
        }
        if (fitsSingle) {
          centre.coefficients.set(single, 0);
          edgeHandled = true;
        } else if (fitsSplit) {
          const left = new Float64Array(12);
          const right = new Float64Array(12);
          const h0: number = middle - from;
          const h1: number = to - middle;
          const span: number = h0 + h1;
          for (const [axis, name] of AXES.entries()) {
            const a = first!.place[name];
            const b = last!.place[name];
            const u = first!.rate[name];
            const v = last!.rate[name];
            const g = gravity[name];
            const delta = b - a - span * (u + 0.5 * g * span);
            const dv = v - u - g * span;
            const d0 = (delta - (h1 / 3) * dv) / (h0 * span * span);
            const d1 = (dv - 3 * d0 * h0 * (h0 + 2 * h1)) / (3 * h1 * h1);
            const c0 = g / 2;
            left.set([a, u, c0, d0], 4 * axis);
            right.set([
              a + h0 * (u + h0 * (c0 + h0 * d0)),
              u + h0 * (g + 3 * h0 * d0),
              c0 + 3 * h0 * d0,
              d1,
            ], 4 * axis);
          }
          boundarySplits.push({ piece, mid: middle, left, right });
          edgeHandled = true;
        }
      } else if (isReleaseEdge) {
        const single = new Float64Array(12);
        let fitsSingle: boolean = true;
        let fitsSplit: boolean = from < middle && middle < to;
        for (const [axis, name] of AXES.entries()) {
          const a = first!.place[name];
          const b = last!.place[name];
          const u = first!.rate[name];
          const v = last!.rate[name];
          const g = gravity[name];
          const rawCubic = (g - (v - u) / h) / (3 * h);
          const [quadratic, cubic] = alignReleaseCoefficients(g, rawCubic, h);
          const travel = h * (u + h * (quadratic + h * cubic));
          const err = Math.abs(travel - (b - a));
          const rounding = 8 * Number.EPSILON *
            (Math.abs(a) + Math.abs(b) + h * (Math.abs(u) + Math.abs(v) + h * Math.abs(g)));
          if (err > Math.min(tolerance, rounding)) fitsSingle = false;
          if (err > tolerance || (6 * err) / (h * h) > edgeAccelLimit) fitsSplit = false;
          single.set([a, u, quadratic, cubic], 4 * axis);
        }
        if (fitsSingle) {
          centre.coefficients.set(single, 12 * piece);
          edgeHandled = true;
        } else if (fitsSplit) {
          const left = new Float64Array(12);
          const right = new Float64Array(12);
          const h0: number = middle - from;
          const h1: number = to - middle;
          const span: number = h0 + h1;
          for (const [axis, name] of AXES.entries()) {
            const a = first!.place[name];
            const b = last!.place[name];
            const u = first!.rate[name];
            const v = last!.rate[name];
            const g = gravity[name];
            const deltaRev = a - b - span * (-v + 0.5 * g * span);
            const dvRev = v - u - g * span;
            const dRev = (deltaRev - (h0 / 3) * dvRev) / (h1 * span * span);
            const d0 = -((dvRev - 3 * dRev * h1 * (h1 + 2 * h0)) / (3 * h0 * h0));
            const [c1, d1] = alignReleaseCoefficients(g, -dRev, h1);
            const u1 = v - h1 * (2 * c1 + 3 * d1 * h1);
            const a1 = b - h1 * (u1 + h1 * (c1 + d1 * h1));
            left.set([a, u, c1 - 3 * d0 * h0, d0], 4 * axis);
            right.set([a1, u1, c1, d1], 4 * axis);
          }
          boundarySplits.push({ piece, mid: middle, left, right });
          edgeHandled = true;
        }
      }
      if (!edgeHandled) for (const [axis, name] of AXES.entries()) {
        const a: number = first!.place[name];
        const b: number = last!.place[name];
        writeMotionPiece(
          centre.coefficients, 4 * (3 * piece + axis), to - from, a, first!.rate[name], b, last!.rate[name],
          middle - from, () => (middleRate ??= leave(read(middle, "right").rate))[name],
          Math.min(tolerance, Number.EPSILON * (Math.abs(a) + Math.abs(b))),
        );
      }
      if (cuts) {
        // The force arm and the push are both cubics. For their product the
        // fourth derivative divided by 4! is bounded on the unit interval
        // by |a4| + 5 |a5| + 15 |a6|. The product of the four distances
        // to the interpolation nodes is at most 1/81 of the fourth power
        // of the span. Allow for rounding the two interior nodes outward.
        const { force, moment } = appliedTerms(applied, centre, { begin: from, end: to }, transfers);
        const bound = AutoMovieGeometryVector3.length(moment[4]!) + 5 * AutoMovieGeometryVector3.length(moment[5]!) + 15 * AutoMovieGeometryVector3.length(moment[6]!);
        let inherited = 0;
        if (errors)
          for (const { record, share } of transfers)
            if (record.interval.start < to && from < record.interval.end)
              inherited += share * (errors.get(record) ?? 0);
        if (bound === 0 && inherited === 0) {
          cuts.push(to);
          continue;
        }
        // An upward pull unloads the support. Bound the reaction over
        // the whole piece before converting a pressure tolerance to Nm.
        const lift = Float64Array.from(force, (term) => -enter(term).y);
        const acceleration = (degree: number): number => {
          const i = 12 * piece + degree;
          return enter({
            x: centre.coefficients[i]!, y: centre.coefficients[i + 4]!, z: centre.coefficients[i + 8]!,
          }).y;
        };
        lift[0] = lift[0]! + mass * (fall + 2 * acceleration(2));
        lift[1] = lift[1]! + mass * 6 * h * acceleration(3);
        const [a, b, c, d] = lift;
        const rounding = 64 * Number.EPSILON * (mass * fall +
          Math.abs(a!) + Math.abs(b!) + Math.abs(c!) + Math.abs(d!));
        const minimum = AutoMovieGeometryCubicPieceOperations.cubicRange(lift, 0, 0, 1).least - rounding;
        // At takeoff or landing the lift and the interpolation remainder
        // vanish together. The two inner Bernstein terms bound the lift
        // below by k u(1-u), up to rounding of the endpoint reactions.
        // Within a piece of width w and local fraction s, u(1-u) is at
        // least w s(1-s). The two interior interpolation factors have
        // absolute product at most 1/4, leaving an error in w cubed.
        const k = inherited === 0 && a! >= -rounding && a! + b! + c! + d! >= -rounding
          ? Math.min(3 * a! + b!, 3 * a! + 2 * b! + c!) - rounding
          : 0;
        const edge = minimum <= 0 && k > 0;
        const budget = (edge ? k : minimum) * tolerance - inherited;
        // As in fitCurve, permit at most sixteen halvings per source piece.
        // Reserve room for both thirds and bound the actual rounded spans.
        const length = to - from;
        // Without a positive budget keep a finite best effort and report
        // the missing proof, even if the local moment is itself cubic.
        const allowance = budget > 0 ? budget : mass * (fall || 1) * tolerance;
        const requested = Math.ceil(edge
          ? AutoMovieGeometryMath.pow(bound / (4 * allowance), 1 / 3)
          : Math.sqrt(Math.sqrt(bound / (64 * allowance))));
        const digit = Number.EPSILON * Math.max(Math.abs(from), Math.abs(to));
        const room = Math.max(1, Math.floor(length / Math.max(2 * near, 64 * digit)));
        const parts = Math.max(1, Math.min(65536, room, requested));
        work?.debit("operations", parts);
        let widest = 0;
        for (let j = 1; j < parts; ++j) {
          const cut = from + length * (j / parts);
          if (cut <= cuts.at(-1)! + near || cut >= to - near) continue;
          widest = Math.max(widest, cut - cuts.at(-1)!);
          cuts.push(cut);
        }
        widest = Math.max(widest, to - cuts.at(-1)!);
        const ratio = widest / length;
        const square = ratio * ratio;
        const error = bound * square * square / 64;
        maximumError = Math.max(maximumError, inherited + error);
        const required = edge ? bound * square * ratio / 4 : error;
        if (budget < required || (bound > 0 && length < 64 * digit))
          unresolvedMoment?.(from, to, budget > 0 ? requested : Infinity, minimum, inherited + error);
        cuts.push(to);
      } else if (load && boundarySplits.length === 0) writeLoad(piece, first!.place, last!.place, load);
    }
    if (boundarySplits.length > 0) {
      const splitByPiece = new Map(boundarySplits.map((one) => [one.piece, one]));
      const nextCount: number = count + boundarySplits.length;
      const nextTimes = new Float64Array(nextCount + 1);
      const nextCoeffs = new Float64Array(12 * nextCount);
      let out: number = 0;
      nextTimes[0] = times[0]!;
      for (let p: number = 0; p < count; ++p) {
        const split = splitByPiece.get(p);
        if (split === undefined) {
          nextCoeffs.set(centre.coefficients.subarray(12 * p, 12 * (p + 1)), 12 * out);
          ++out;
          nextTimes[out] = times[p + 1]!;
        } else {
          nextCoeffs.set(split.left, 12 * out);
          ++out;
          nextTimes[out] = split.mid;
          nextCoeffs.set(split.right, 12 * out);
          ++out;
          nextTimes[out] = times[p + 1]!;
        }
      }
      times = nextTimes;
      count = nextCount;
      centre = { kind: "place", width: 3, times, coefficients: nextCoeffs };
      if (load) {
        load = { force: write(), moment: write() };
        for (let p: number = 0; p < count; ++p)
          writeLoad(
            p,
            readVectorCurve(centre, times[p]!, "right"),
            readVectorCurve(centre, times[p + 1]!, "left"),
            load,
          );
      }
    }
    if (load && cuts) {
      if (cuts.length !== times.length) {
        // Restrict the original centre exactly. Refitting it from the motion
        // here would also change the acceleration used to compute the load.
        const original = centre;
        times = Float64Array.from(cuts);
        count = times.length - 1;
        centre = write();
        load = { force: write(), moment: write() };
        for (let piece = 0; piece < count; ++piece) {
          const rows = cutCurveNumbers(original, { begin: times[piece]!, end: times[piece + 1]! });
          for (const [axis, row] of rows.entries())
            centre.coefficients.set(row, 4 * (3 * piece + axis));
        }
      }
      for (let piece = 0; piece < count; ++piece)
        writeLoad(piece, readVectorCurve(centre, times[piece]!, "right"), readVectorCurve(centre, times[piece + 1]!, "left"), load);
    }
    function writeLoad(
      piece: number,
      start: IAutoMovieVector3,
      finish: IAutoMovieVector3,
      target: IAutoMovieResolvedMass.ILoad,
    ): void {
      const from = times[piece]!;
      const to = times[piece + 1]!;
      const [begun, ended]: readonly IWrench[] = [[from, "right"] as const, [to, "left"] as const].map(
        ([second, side]) => loadAt(second, side, piece, side === "left" ? finish : start),
      );
      const span = to - from;
      const firstThird = from + span / 3;
      const lastThird = to - span / 3;
      // The centre acceleration alone is linear. An external load, a carried
      // load or the change of angular momentum can bend between the ends.
      const curved = (inner || applied.length || holders.length) &&
        from < firstThird && firstThird < lastThird && lastThird < to;
      const sample = (second: number): IWrench =>
        loadAt(second, "right", piece, readVectorCurve(centre, second, "right"));
      const left = curved ? sample(firstThird) : null;
      const right = curved ? sample(lastThird) : null;
      for (const [axis, name] of AXES.entries()) {
        const offset = 4 * (3 * piece + axis);
        for (const field of ["force", "moment"] as const) {
          const numbers = target[field].coefficients;
          const a = begun![field][name];
          const b = ended![field][name];
          const slope = (b - a) / span;
          numbers[offset] = a;
          numbers[offset + 1] = slope;
          if (!left || !right) continue;
          // Subtract the chord. The remainder at t is t (t - span) times a line.
          const u = firstThird - from;
          const v = lastThird - from;
          const c = (left[field][name] - a - u * slope) / (u * (u - span));
          const d = (right[field][name] - a - v * slope) / (v * (v - span));
          const change = (d - c) / (v - u);
          const initial = c - u * change;
          numbers[offset + 1] = slope - span * initial;
          numbers[offset + 2] = initial - span * change;
          numbers[offset + 3] = change;
        }
      }
    }
    const record: IAutoMovieResolvedMass = {
      bodies,
      phase,
      interval: { start: begin, end },
      mass,
      centre,
      load,
    };
    if (maximumError > 0) errors?.set(record, maximumError);
    return record;

    function loadAt(
      second: number,
      side: AutoMovieCompilerSide,
      piece: number,
      place: IAutoMovieVector3,
    ): IWrench {
      const since: number = second - times[piece]!;
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
        AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, 4 * (3 * piece + axis), since),
      );
      // A nearby calculated key cannot move a stated force or change the active bearer.
      const given: IWrench = sumAppliedForces(applied, second, side, place);
      const laid: IWrench = burdens(second, side, place);
      return {
        force: AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract({ x: x!, y: y!, z: z! }, gravity), mass),
          AutoMovieGeometryVector3.add(given.force, laid.force),
        ),
        moment: AutoMovieGeometryVector3.subtract(
          readInnerRate(inner, inner ? at(second, side) : second, side),
          AutoMovieGeometryVector3.add(given.moment, laid.moment),
        ),
      };
    }
  });
}

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];

/**
 * Align `[quadratic, cubic]` on a release piece of length `h` so `2*quadratic + 6*cubic*h`
 * hits free-fall gravity `g` (exact zero on zero-gravity axes, and never pulling past `g`
 * into negative lift by 1 ULP of cancellation on gravity axes).
 */
function alignReleaseCoefficients(
  g: number,
  rawCubic: number,
  h: number,
): readonly [quadratic: number, cubic: number] {
  let quadratic: number = g / 2 - 3 * rawCubic * h;
  let cubic: number = rawCubic;
  if (g === 0) return [quadratic, cubic];
  const rawErr: number = Math.abs(2 * quadratic + 6 * cubic * h - g);
  if (rawErr > 0) {
    const exactCubic: number = (g / 2 - quadratic) / (3 * h);
    // Dividing by a short span can overflow the adjusted cubic coefficient.
    if (
      !AutoMovieGeometryMath.overflowsBinary64(exactCubic) &&
      Math.abs(2 * quadratic + 6 * exactCubic * h - g) < rawErr
    )
      cubic = exactCubic;
  }
  if ((2 * quadratic + 6 * cubic * h - g) * -g < 0)
    quadratic = AutoMovieGeometryMath.adjacentFloat64(quadratic, g < 0);
  return [quadratic, cubic];
}
