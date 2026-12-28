import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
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
 * @param at At which second what acts on the mass is read for one side of a knot. Absent, at the knot.
 */
export function writeMassRecords(
  bodies: Int32Array,
  stretches: readonly IMassStretch[],
  { seconds, read, landings, releases }: Pick<IMassLaid, "seconds" | "read" | "landings" | "releases">,
  { frame: { leave }, gravity, near, tolerance, unresolvedMoment }:
    Pick<IMassWorld, "frame" | "gravity" | "near" | "tolerance" | "unresolvedMoment">,
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: Vector,
  ) => IWrench,
  at: (second: number, side: AutoMovieCompilerSide) => number = (second) => second,
): readonly IAutoMovieResolvedMass[] {
  // Stretches and knots both come in time order. Adjacent stretches still read their
  // shared endpoint on opposite sides, even if no inner knot survives.
  let next: number = 0;
  return stretches.map((
    { begin, end, law, source, holders },
  ): IAutoMovieResolvedMass => {
    const { phase, mass, applied, inner } = source;
    while (next < seconds.length && seconds[next]! <= begin + near) ++next;
    const firstKnot: number = next;
    while (next < seconds.length && seconds[next]! < end - near) ++next;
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
    const cuts: number[] | null = load && applied.some(({ at }) => at) ? [begin] : null;
    for (let piece: number = 0; piece < count; ++piece) {
      const [from, to]: readonly [number, number] = [times[piece]!, times[piece + 1]!];
      const [first, last]: readonly IMassPoint[] = [read(from, "right"), read(to, "left")].map(
        ({ place, rate }) => ({ place: leave(place), rate: leave(rate) }),
      );
      const middle: number = from + (to - from) / 2;
      let middleRate: Vector | undefined;
      // At a smooth landing gravity and both velocities determine the
      // first cubic. Accept that representation only if the integrated
      // displacement closes on every axis. Mixing it with a fitted shear
      // on another axis can turn a finite reaction into infinite friction.
      const landing = piece === 0 && landings?.has(from) && !applied.length && !holders.length &&
        AXES.every((name, axis) => {
          const h = to - from;
          const a = first!.place[name];
          const b = last!.place[name];
          const u = first!.rate[name];
          const v = last!.rate[name];
          const g = gravity[name];
          const cubic = ((v - u) / h - g) / (3 * h);
          const travel = h * (u + h * (g / 2 + h * cubic));
          const rounding = 8 * Number.EPSILON *
            (Math.abs(a) + Math.abs(b) + h * (Math.abs(u) + Math.abs(v) + h * Math.abs(g)));
          if (!(Math.abs(travel - (b - a)) <= Math.min(tolerance, rounding))) return false;
          centre.coefficients.set([a, u, g / 2, cubic], 4 * axis);
          return true;
        });
      // At a smooth release gravity and both velocities determine the
      // last cubic symmetrically, avoiding 1/h^2 rounding drift on short
      // unloading pieces near takeoff.
      const release = !landing && piece === count - 1 && releases?.has(to) && !applied.length && !holders.length &&
        AXES.every((name, axis) => {
          const h = to - from;
          const a = first!.place[name];
          const b = last!.place[name];
          const u = first!.rate[name];
          const v = last!.rate[name];
          const g = gravity[name];
          const cubic = (g - (v - u) / h) / (3 * h);
          const quadratic = g / 2 - 3 * cubic * h;
          const travel = h * (u + h * (quadratic + h * cubic));
          const rounding = 8 * Number.EPSILON *
            (Math.abs(a) + Math.abs(b) + h * (Math.abs(u) + Math.abs(v) + h * Math.abs(g)));
          if (!(Math.abs(travel - (b - a)) <= Math.min(tolerance, rounding))) return false;
          centre.coefficients.set([a, u, quadratic, cubic], 4 * (3 * piece + axis));
          return true;
        });
      if (!landing && !release) for (const [axis, name] of AXES.entries()) {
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
        const { moment } = appliedTerms(applied, centre, { begin: from, end: to });
        const bound = V.length(moment[4]!) + 5 * V.length(moment[5]!) + 15 * V.length(moment[6]!);
        const budget = mass * (V.length(gravity) || 1) * tolerance;
        // As in fitCurve, permit at most sixteen halvings per source piece.
        // Reserve room for both thirds and bound the actual rounded spans.
        const length = to - from;
        const requested = Math.ceil(Math.sqrt(Math.sqrt(bound / (64 * budget))));
        const digit = Number.EPSILON * Math.max(Math.abs(from), Math.abs(to));
        const room = Math.max(1, Math.floor(length / Math.max(2 * near, 64 * digit)));
        const parts = Math.max(1, Math.min(65536, room, requested));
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
        if (
          bound > 0 && (length < 64 * digit || bound * square * square > 64 * budget)
        )
          unresolvedMoment?.(from, to, requested);
        cuts.push(to);
      } else if (load) writeLoad(piece, first!.place, last!.place, load);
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
      start: Vector,
      finish: Vector,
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
    return {
      bodies,
      phase,
      interval: { start: begin, end },
      mass,
      centre,
      load,
    };

    function loadAt(
      second: number,
      side: AutoMovieCompilerSide,
      piece: number,
      place: Vector,
    ): IWrench {
      const since: number = second - times[piece]!;
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
        Cubic.cubicAcceleration(centre.coefficients, 4 * (3 * piece + axis), since),
      );
      const then: number = at(second, side);
      const given: IWrench = sumAppliedForces(applied, then, side, place);
      const laid: IWrench = burdens(then, side, place);
      return {
        force: V.subtract(
          V.scale(V.subtract({ x: x!, y: y!, z: z! }, gravity), mass),
          V.add(given.force, laid.force),
        ),
        moment: V.subtract(
          readInnerRate(inner, then, side),
          V.add(given.moment, laid.moment),
        ),
      };
    }
  });
}

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];
