import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { fitMotion } from "./fitMotion";
import { frameMotion } from "./frameMotion";
import { relativeMotion } from "./relativeMotion";
import { stagingFinding } from "./stagingFinding";
import { tellAt } from "./tellAt";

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
 */
export function fitRoot(props: {
  readonly timed: ITimed;
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly holder: IAutoMovieResolvedFrame;
  readonly within: IAutoMovieResolvedFrame;
  readonly own: (second: number, side: AutoMovieCompilerSide, bearer: IMoving, within: IMoving) => IMoving;
  readonly bends: Iterable<number>;
  readonly done: readonly IAutoMovieResolvedPieces[];
}): IAutoMovieStagingResult<IRootCurves> {
  const { timed, body, interval, holder, within, done } = props;
  const { staging } = timed;
  const { id } = staging.bodies[body]!;
  const read = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const frames: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, done, [holder, within], second, side);
    if (!frames.success) return frames;
    const [bearer, base] = frames.value as readonly [IMoving, IMoving];
    return { success: true, value: relativeMotion(bearer, props.own(second, side, bearer, base)) };
  };

  const named: ReadonlySet<number> = new Set([...bodiesOfFrame(holder), ...bodiesOfFrame(within)]);
  const unknown: number | undefined = [...named].find((one) => {
    const covered: number = Math.max(-Infinity, ...done.filter((entry) => entry.body === one).map((entry) => entry.interval.end));
    return covered < interval.end;
  });
  if (unknown !== undefined)
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "uncalculated",
          segments: ["bodies", body],
          value: id,
          expected: "Bodies whose places follow from each other in one direction",
          reason: `${id} moves on or beside ${staging.bodies[unknown]!.id}, whose own place is not known before that of ${id}.`,
          fix: `State the way of ${id} in the world, or let ${staging.bodies[unknown]!.id} follow a way of its own.`,
        }),
      ],
    };
  return fitMotion({
    interval,
    bends: [...props.bends, ...bendsOf(staging, done, named)],
    read,
    tolerance: staging.staging.tolerance,
    name: `The root of ${id}`,
    tell: tellAt(timed.passes, ["bodies", body]),
  });
}
