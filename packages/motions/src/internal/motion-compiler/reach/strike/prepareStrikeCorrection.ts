import {
  AutoMovieCoreMotionTrajectory,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedVector } from "../../../prepared-track-sampling/prepareReadPreparedVector";
import { polynomialThroughReads } from "../../../prepared-tracks/polynomialThroughReads";
import { ZERO } from "../../../reference-frames/ZERO";
import type { IStrikeCorrection } from "./IStrikeCorrection";

/**
 * Add late corrections to a committed strike.
 *
 * Each correction is a minimum-jerk unit superposed on the movement under way,
 * which is neither stopped nor planned again (Flash and Henis 1991, "Arm
 * trajectory modifications during reaching towards visual targets"). After the
 * follow-through one more unit takes their sum back, so the limb returns to
 * where the body holds it.
 *
 * The drive and the corrections are polynomials between their starts. Their sum
 * has the drive's degree, and `degree + 1` reads fix it exactly.
 *
 * @param units The corrections in order of their start, each ending at contact.
 * @param through The second the follow-through ends.
 * @param end The second the limb is back.
 */
export function prepareStrikeCorrection(
  units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  through: number,
  end: number,
): IStrikeCorrection {
  const total: IAutoMovieVector3 = units.reduce(
    (point, { displacement }): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(point, displacement),
    ZERO,
  );
  const read: ReturnType<typeof AutoMovieCoreMotionTrajectory.prepareSuperposeMinimumJerkPosition> =
    AutoMovieCoreMotionTrajectory.prepareSuperposeMinimumJerkPosition([
      ...units,
      {
        start: through,
        end,
        displacement: AutoMovieCoreVector3.scale(total, -1),
      },
    ]);
  const at = (t: number): IAutoMovieVector3 => read(ZERO, t);
  const starts: number[] = units.map(({ start }): number => start);
  return {
    at,
    add(
      curve: IAutoMovieMotionHumanPreparedCurve,
    ): IAutoMovieMotionHumanPreparedCurve {
      const degree: number = curve.degree;
      const times: number[] = [...curve.times, ...starts]
        .sort((a, b): number => a - b)
        .filter((t, i, sorted): boolean => i === 0 || t > sorted[i - 1]!);
      const position: (t: number) => IAutoMovieVector3 =
        prepareReadPreparedVector(curve);
      const coefficients: number[] = times
        .slice(1)
        .flatMap((last, i): number[] => {
          const first: number = times[i]!;
          const span: number = last - first;
          const values: IAutoMovieVector3[] = Array.from(
            { length: degree + 1 },
            (_, j): IAutoMovieVector3 => {
              const t: number = j === degree ? last : first + (j * span) / degree;
              return AutoMovieCoreVector3.add(position(t), at(t));
            },
          );
          return (["x", "y", "z"] as const).flatMap((axis): number[] =>
            polynomialThroughReads(
              values.map((point): number => point[axis]),
              span,
            ),
          );
        });
      return { ...curve, times, coefficients };
    },
  };
}
