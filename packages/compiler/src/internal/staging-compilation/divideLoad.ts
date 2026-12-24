import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { bendsOf } from "./bendsOf";
import { divideWrench } from "./divideWrench";
import { fineTolerance } from "./fineTolerance";
import { fitCurve } from "./fitCurve";
import { secondsWithin } from "./secondsWithin";
import { standCurve } from "./standCurve";

/** What one link gets over time. */
interface ILinkLoad {
  readonly body: number;
  readonly link: number;

  /** Newtons in world axes. */
  readonly force: IAutoMovieStagedCurve;

  /** Newton metres about the origin of the link, in world axes. */
  readonly moment: IAutoMovieStagedCurve;
}

/**
 * Seconds over which a rate is read, near the cube root of the rounding of a double for movements of
 * seconds. What it misses shows where the curve is compared, which halves its piece.
 */
const RATE: number = 1 / 8192;

/**
 * Divide a load on a frame among the links that place it, over a time in which their movement is
 * finished.
 *
 * The load may be wrong by as much as a shift of the frame by a small part of the tolerance makes.
 *
 * @param props.axes Another frame that `wrenchOf` reads.
 * @param props.bends Seconds at which the load itself may bend or jump.
 * @param props.wrenchOf Gives force and moment about the frame in world axes, from where both frames are.
 * @param props.name What loads, for a finding.
 * @param props.tell Takes a finding without a place.
 * @returns Only links that get something. None when no link places the frame.
 */
export function divideLoad(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly frame: IAutoMovieResolvedFrame;
  readonly axes: IAutoMovieResolvedFrame;
  readonly interval: IAutoMovieMotionInterval;
  readonly bends: Iterable<number>;
  readonly wrenchOf: (
    second: number,
    side: AutoMovieCompilerSide,
    at: IAutoMovieRigidTransform,
    axes: IAutoMovieRigidTransform,
  ) => ArrayLike<number>;
  readonly name: string;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<readonly ILinkLoad[]> {
  type IShares = Extract<ReturnType<typeof divideWrench>, { readonly success: true }>["value"];
  const { timed, pieces, frame, axes, interval, name, tell } = props;
  const { staging, schedule } = timed;
  const { start, end } = interval;
  const known: Map<string, IAutoMovieStagingResult<IShares>> = new Map();
  const divide = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IShares> => {
    const key: string = `${side}/${second}`;
    const before: IAutoMovieStagingResult<IShares> | undefined = known.get(key);
    if (before !== undefined) return before;
    const now: IAutoMovieStagingResult<IShares> = divideWrench({
      timed,
      pieces,
      frame,
      axes,
      second,
      side,
      wrenchOf: (at, inside) => props.wrenchOf(second, side, at, inside),
    });
    known.set(key, now);
    return now;
  };

  const seconds: readonly number[] = start < end
    ? secondsWithin(interval, [
        ...props.bends,
        ...schedule.seconds,
        ...bendsOf(staging, pieces, staging.bodies.keys()),
      ])
    : [start];
  const looks: IShares[] = [];
  for (const second of seconds) {
    const one: IAutoMovieStagingResult<IShares> = divide(
      second,
      second === end ? "left" : "right",
    );
    if (!one.success) return one;
    looks.push(one.value);
  }
  const reach: number = Math.max(0, ...looks.flat().map(({ arm }) => arm));
  // Without any arm a moment counts at a metre.
  const size: number = reach === 0 ? 1 : reach;
  const lengthOf = (values: Float64Array, from: number): number => Math.sqrt(
    values[from]! ** 2 + values[from + 1]! ** 2 + values[from + 2]! ** 2,
  );
  const most: number = Math.max(
    0,
    ...looks.flat().map(({ values }) => lengthOf(values, 0) + lengthOf(values, 3) / size),
  );
  if (most === 0) return { success: true, value: [] };

  const error: number = most *
    fineTolerance(staging.staging.tolerance).distance;
  const step: number = Math.min(RATE, (end - start) / 4);
  const loads: ILinkLoad[] = [];
  for (const [index, { body, link, values: first }] of looks[0]!.entries()) {
    const write = (
      from: 0 | 3,
    ): IAutoMovieStagingResult<IAutoMovieStagedCurve> => {
      if (!(start <
        end))
        return { success: true, value: standCurve("place", first.slice(from, from + 3), interval) };
      return fitCurve({
        kind: "place",
        seconds,
        read: (second, side) => {
          const way: number = side === "left" ? -step : step;
          const near: Float64Array[] = [];
          for (const share of [0, 1 / 2, 1]) {
            const one: IAutoMovieStagingResult<IShares> = divide(
              second + share * way,
              side,
            );
            if (!one.success) return one;
            near.push(one.value[index]!.values.slice(from, from + 3));
          }
          const [here, half, whole] = near as [Float64Array, Float64Array, Float64Array];
          return {
            success: true,
            value: {
              values: here,
              rates: here.map(
                (value, axis) => (4 * half[axis]! - whole[axis]! - 3 * value) / way,
              ),
            },
          };
        },
        tolerance: from === 0 ? error / size : error,
        name,
        tell,
      });
    };
    const force: IAutoMovieStagingResult<IAutoMovieStagedCurve> = write(0);
    if (!force.success) return force;
    const moment: IAutoMovieStagingResult<IAutoMovieStagedCurve> = write(3);
    if (!moment.success) return moment;
    if (
      [force, moment].some(({ value }) => value.coefficients.some((one) => one !== 0))
    )
      loads.push({ body, link, force: force.value, moment: moment.value });
  }
  return { success: true, value: loads };
}
