import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * A left window reflected onto the right (rule J6). For reflection R in the
 * median plane, the reversed phase takes the frame (R axis, -R turn).
 * Its cross product is R(axis x turn), so only the bearing turn changes
 * sign. Station shift and tilt follow the reversed columns unchanged.
 *
 * @param relief The left relief.
 * @param name The right relief's name.
 * @param origin The reflected chart's phase at zero, in radians.
 * @returns The right relief.
 */
export function humanTrunkReliefNetMirror(
  relief: IAutoMovieLoftRelief,
  name: string,
  origin: number = 2 * Math.PI,
): IAutoMovieLoftRelief {
  const n: number = relief.columns;
  function reverse(values: readonly number[], sign: number = 1): number[] {
    return values.map((_: number, i: number): number =>
      sign * values[i + n - 1 - 2 * (i % n)]!,
    );
  }
  const { turn, bearing, shift } = relief;

  return {
    ...relief,
    name,
    phases: {
      start: origin - relief.phases.end,
      end: origin - relief.phases.start,
    },
    axis: [relief.axis[0], relief.axis[1], -relief.axis[2]],
    heights: reverse(relief.heights),
    ...(shift === undefined ? {} : { shift: reverse(shift) }),
    ...(turn === undefined ? {} : { turn: [-turn[0], -turn[1], turn[2]] }),
    ...(bearing === undefined ? {} : {
      bearing: {
        turn: reverse(bearing.turn, -1),
        ...(bearing.tilt === undefined ? {} : { tilt: reverse(bearing.tilt) }),
      },
    }),
  };
}
