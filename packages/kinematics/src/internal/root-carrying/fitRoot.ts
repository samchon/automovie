import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFittedBefore } from "../curve-writing/IFittedBefore";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { boundRow } from "../curve-writing/boundRow";
import { fitMotion } from "../curve-writing/fitMotion";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { boundMotion } from "../frame-moving/boundMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { seenRates } from "../least-work/seenRates";
import { shiftRates } from "../least-work/shiftRates";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { RateBound } from "../mass-movement/RateBound";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { ILaidRoot } from "./ILaidRoot";

/**
 * Write a root in the axes of what bears it, where its movement there is no cubic.
 *
 * It is so when the bearer moves by itself, or when a way leads another place of the body
 * than its root. The curves meet the product of these movements within the tolerance of the
 * staging, and they bend where one of them does.
 *
 * Between two bends the product rule bounds that product by both frames and by what is stated.
 * Where a frame has no bound, the time is given as open.
 *
 * @param props.holder The link that bears the root, or a frame of the world.
 * @param props.within The frame in which the movement of the root is stated.
 * @param props.own Tells how the root moves in the world while both of these frames move.
 * @param props.stated Bounds what is stated in the axes of `within` over a part without a bend.
 * @param props.arm Metres from what is stated to the root, where the root is turned as its bearer.
 *   Absent, the root itself is stated.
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
  readonly stated: (part: IAutoMovieMotionInterval) => RateBound;
  readonly arm?: number;
  readonly bends: Iterable<number>;
  /** The source states a distinct frame on the right of the last cut. */
  readonly terminal?: boolean;
  readonly done: readonly IAutoMovieResolvedPieces[];
  readonly before?: IFittedBefore<IRootCurves>;
}): IAutoMovieStagingResult<ILaidRoot> {
  const { timed, body, interval, holder, within, stated, arm, done } = props;
  const { staging } = timed;
  const { id } = staging.bodies[body]!;
  /** Metres from the bearer to the root at each second that was read on its right side. */
  const apart: Map<number, number> = new Map();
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
    const root: IMoving = props.own(second, side, bearer, base);
    if (side === "right")
      apart.set(second, AutoMovieGeometryVector3.distance(bearer.at.position, root.at.position));
    return {
      success: true,
      value: relativeMotion(bearer, root),
      ...(frames.warnings?.length ? { warnings: frames.warnings } : {}),
    };
  };

  const [around, base] = [holder, within].map((frame) => boundMotion(timed, done, frame)) as [
    ReturnType<typeof boundMotion>, ReturnType<typeof boundMotion>,
  ];
  const rates = ({ start, end }: IAutoMovieMotionInterval): RateBound => {
    const [bearer, axes] = [around, base].map((one) => one?.rates(start, end) ?? null) as [RateBound, RateBound];
    // A part begins at a second that is read already, on its right side.
    const distance: number | undefined = apart.get(start);
    if (bearer === null || axes === null || distance === undefined) return null;
    const own: RateBound = stated({ start, end });
    if (own === null) return null;
    if (bearer === "shorter" || axes === "shorter" || own === "shorter") return "shorter";
    const seen: IFrameRates = seenRates(
      bearer,
      { place: shiftRates(axes, own.place).place, turn: multiplyVariation(axes.turn, own.turn) },
      distance + (arm ?? 0),
      end - start,
    );
    if (arm === undefined) return seen;
    // The arm stands in the axes of the bearer, and so does the turn.
    const place: Float64Array = Float64Array.from(seen.place);
    place[0]! += arm;
    return { place, turn: Float64Array.of(1, 0, 0, 0, 0) };
  };

  const named: ReadonlySet<number> = new Set([
    ...bodiesOfFrame(holder),
    ...bodiesOfFrame(within),
  ]);
  const seconds: readonly number[] = secondsWithin(interval, [
    ...props.bends,
    ...lateBends(bendsOf(staging, done, named), [holder, within]),
    ...(around?.knots ?? []),
    ...(base?.knots ?? []),
    ...requestedInstants(timed.passes),
  ]);
  const open: IAutoMovieMotionInterval[] = [];
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval,
    bends: seconds,
    read,
    tolerance: staging.staging.tolerance,
    bound: boundRow(rates),
    open: (one) => void open.push(one),
    name: `The root of ${id}`,
    tell: tellAt(timed.passes, ["bodies", body]),
    ...(props.before === undefined ? {} : { before: props.before }),
  });
  if (!curves.success) return curves;
  const found = { seconds, ...(open[0] === undefined ? {} : { open: open[0] }) };
  if (!props.terminal) return { ...curves, value: { ...curves.value, ...found } };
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
      ...found,
      place: { ...curves.value.place, terminal: last.value.place.values },
      attitude: { ...curves.value.attitude, terminal: last.value.attitude.values },
    },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
