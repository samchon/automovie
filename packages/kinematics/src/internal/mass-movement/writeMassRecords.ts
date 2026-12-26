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
import { sumAppliedForces } from "./sumAppliedForces";

/**
 * Write the way of a common mass, with what all that bears it gives together.
 *
 * Between two knots the centre is one cubic for each axis and the load is straight. The load is
 * what the change of the movement and the turning of the limbs ask for beside the weight, what is
 * applied and what others lay on the mass.
 *
 * @param burdens Force and moment about a centre that other groups lay on this one, in the world.
 */
export function writeMassRecords(
  bodies: Int32Array,
  stretches: readonly IMassStretch[],
  { seconds, read }: IMassLaid,
  { frame: { leave }, gravity, near, tolerance }: IMassWorld,
  burdens: (second: number, side: AutoMovieCompilerSide, centre: Vector) => IWrench,
): readonly IAutoMovieResolvedMass[] {
  return stretches.map(({ begin, end, law, source }): IAutoMovieResolvedMass => {
    const { phase, mass, applied, inner } = source;
    const times: Float64Array = Float64Array.of(
      begin,
      ...seconds.filter((second) => second > begin + near && second < end - near),
      end,
    );
    const count: number = times.length - 1;
    const centre: Float64Array = new Float64Array(12 * count);
    const [force, moment]: readonly [Float64Array, Float64Array] = [new Float64Array(12 * count), new Float64Array(12 * count)];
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
          centre, 4 * (3 * piece + axis), to - from, a, first!.rate[name], b, last!.rate[name],
          middle - from, () => (middleRate ??= leave(read(middle, "right").rate))[name],
          Math.min(tolerance, Number.EPSILON * (Math.abs(a) + Math.abs(b))),
        );
      }
      if (law === "free") continue;
      const [begun, ended]: readonly IWrench[] = [[from, "right"] as const, [to, "left"] as const].map(
        ([second, side]) => loadAt(second, side, piece, side === "left" ? last!.place : first!.place),
      );
      for (const [axis, name] of AXES.entries()) {
        const offset: number = 4 * (3 * piece + axis);
        for (const [numbers, a, b] of [
          [force, begun!.force[name], ended!.force[name]],
          [moment, begun!.moment[name], ended!.moment[name]],
        ] as const) {
          numbers[offset] = a;
          numbers[offset + 1] = (b - a) / (to - from);
        }
      }
    }
    const write = (coefficients: Float64Array): IAutoMovieStagedCurve => ({
      kind: "place",
      width: 3,
      times,
      coefficients,
    });
    return {
      bodies,
      phase,
      interval: { start: begin, end },
      mass,
      centre: write(centre),
      load: law === "free"
        ? null
        : { force: write(force), moment: write(moment) },
    };

    function loadAt(
      second: number,
      side: AutoMovieCompilerSide,
      piece: number,
      place: Vector,
    ): IWrench {
      const at: number = side === "left" ? times[piece + 1]! - times[piece]! : 0;
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
        Cubic.cubicAcceleration(centre, 4 * (3 * piece + axis), at),
      );
      const given: IWrench = sumAppliedForces(applied, second, side, place);
      const laid: IWrench = burdens(second, side, place);
      return {
        force: V.subtract(
          V.scale(V.subtract({ x: x!, y: y!, z: z! }, gravity), mass),
          V.add(given.force, laid.force),
        ),
        moment: V.subtract(
          readInnerRate(inner, second, side),
          V.add(given.moment, laid.moment),
        ),
      };
    }
  });
}

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];
