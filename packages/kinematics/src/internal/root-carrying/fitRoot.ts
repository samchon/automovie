import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFittedBefore } from "../curve-writing/IFittedBefore";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fitMotion } from "../curve-writing/fitMotion";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { ILaidRoot } from "./ILaidRoot";

/**
 * Write a root in the axes of what bears it, where its movement there is no cubic.
 *
 * It is so when the bearer moves by itself, or when a way leads another place of the body
 * than its root. The curves meet the product of these movements within the tolerance of the
 * staging, and they bend where one of them does.
 *
 * @param props.holder The link that bears the root, or a frame of the world.
 * @param props.within The frame in which the movement of the root is stated.
 * @param props.own Tells how the root moves in the world while both of these frames move.
 * @param props.bends Seconds at which what is stated bends.
 * @param props.done The finished movement of every body that both frames read.
 * @param props.before What was written for another movement of these bodies.
 */
export function fitRoot(props: {
  readonly timed: ITimed;
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly holder: IAutoMovieResolvedFrame;
  readonly within: IAutoMovieResolvedFrame;
  readonly own: (
    second: number,
    side: AutoMovieCompilerSide,
    bearer: IMoving,
    within: IMoving,
  ) => IMoving;
  readonly bends: Iterable<number>;
  /** The source states a distinct frame on the right of the last cut. */
  readonly terminal?: boolean;
  readonly done: readonly IAutoMovieResolvedPieces[];
  readonly before?: IFittedBefore<IRootCurves>;
}): IAutoMovieStagingResult<ILaidRoot> {
  const { timed, body, interval, holder, within, done } = props;
  const { staging } = timed;
  const { id } = staging.bodies[body]!;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const frames: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      done,
      [holder, within],
      second,
      side,
    );
    if (!frames.success) return frames;
    const [bearer, base] = frames.value as readonly [IMoving, IMoving];
    return {
      success: true,
      value: relativeMotion(bearer, props.own(second, side, bearer, base)),
      ...(frames.warnings?.length ? { warnings: frames.warnings } : {}),
    };
  };

  const named: ReadonlySet<number> = new Set([
    ...bodiesOfFrame(holder),
    ...bodiesOfFrame(within),
  ]);
  const seconds: readonly number[] = secondsWithin(interval, [
    ...props.bends,
    ...lateBends(bendsOf(staging, done, named), [holder, within]),
  ]);
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval,
    bends: seconds,
    read,
    tolerance: staging.staging.tolerance,
    name: `The root of ${id}`,
    tell: tellAt(timed.passes, ["bodies", body]),
    ...(props.before === undefined ? {} : { before: props.before }),
  });
  if (!curves.success) return curves;
  if (!props.terminal) return { ...curves, value: { ...curves.value, seconds } };
  const last = read(interval.end, "right");
  if (!last.success)
    return curves.warnings?.length
      ? { ...last, warnings: [...curves.warnings, ...(last.warnings ?? [])] }
      : last;
  const warnings = [
    ...(curves.warnings ?? []),
    ...(last.warnings ?? []),
  ];
  return {
    success: true,
    value: {
      seconds,
      place: { ...curves.value.place, terminal: last.value.place.values },
      attitude: { ...curves.value.attitude, terminal: last.value.attitude.values },
    },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
