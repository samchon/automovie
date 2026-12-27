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
  { seconds, read }: Pick<IMassLaid, "seconds" | "read">,
  { frame: { leave }, gravity, near, tolerance }: Pick<IMassWorld, "frame" | "gravity" | "near" | "tolerance">,
  burdens: (second: number, side: AutoMovieCompilerSide, centre: Vector) => IWrench,
  at: (second: number, side: AutoMovieCompilerSide) => number = (second) => second,
): readonly IAutoMovieResolvedMass[] {
  // Stretches and knots both come in time order. Adjacent stretches still read their
  // shared endpoint on opposite sides, even if no inner knot survives.
  let next: number = 0;
  return stretches.map(({ begin, end, law, source, holders }): IAutoMovieResolvedMass => {
    const { phase, mass, applied, inner } = source;
    while (next < seconds.length && seconds[next]! <= begin + near) ++next;
    const firstKnot: number = next;
    while (next < seconds.length && seconds[next]! < end - near) ++next;
    const times: Float64Array = new Float64Array(next - firstKnot + 2);
    times[0] = begin;
    for (let i: number = firstKnot; i < next; ++i) times[i - firstKnot + 1] = seconds[i]!;
    times[times.length - 1] = end;
    const count: number = times.length - 1;
    const write = (): IAutoMovieStagedCurve => ({
      kind: "place",
      width: 3,
      times,
      coefficients: new Float64Array(12 * count),
    });
    const centre: IAutoMovieStagedCurve = write();
    const load: IAutoMovieResolvedMass.ILoad | null = law === "free"
      ? null
      : { force: write(), moment: write() };
    for (let piece: number = 0; piece < count; ++piece) {
      const [from, to]: readonly [number, number] = [times[piece]!, times[piece + 1]!];
      const [first, last]: readonly IMassPoint[] = [read(from, "right"), read(to, "left")].map(
        ({ place, rate }) => ({ place: leave(place), rate: leave(rate) }),
      );
      const middle: number = from + (to - from) / 2;
      let middleRate: Vector | undefined;
      for (const [axis, name] of AXES.entries()) {
        const a: number = first!.place[name];
        const b: number = last!.place[name];
        writeMotionPiece(
          centre.coefficients, 4 * (3 * piece + axis), to - from, a, first!.rate[name], b, last!.rate[name],
          middle - from, () => (middleRate ??= leave(read(middle, "right").rate))[name],
          Math.min(tolerance, Number.EPSILON * (Math.abs(a) + Math.abs(b))),
        );
      }
      if (!load) continue;
      const [begun, ended]: readonly IWrench[] = [[from, "right"] as const, [to, "left"] as const].map(
        ([second, side]) => loadAt(second, side, piece, side === "left" ? last!.place : first!.place),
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
          const numbers = load[field].coefficients;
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
          const start = c - u * change;
          numbers[offset + 1] = slope - span * start;
          numbers[offset + 2] = start - span * change;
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
