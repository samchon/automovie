import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieCoreVector3 } from "@automovie/core";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IAnswerPush } from "./IAnswerPush";

/**
 * The push an answer meets (`IAutoMovieMotionHumanForce.IRespond`).
 *
 * A stated impulse or push meets the body at the answer's start. Unstated,
 * the film's impulses on the performer in this action answer: the last to
 * land at or before the start, met at the start, or else the first to land
 * after it, met where it lands, summed with any landing on the same second.
 *
 * @param context The performer.
 * @param props The stated impulse or push, if any.
 * @param start The answer's start, action seconds.
 * @param end The end of the span the film's impulses are read in.
 * @param path The operation's address.
 * @returns The push's action second and impulse, or a finding on the push.
 */
export function readAnswerPush(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanForce.IRespond, "impulse" | "push">,
  start: number,
  end: number,
  path: string,
): IAutoMovieResult<IAnswerPush, IAutoMovieMotionError, null> {
  const refuse = (
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): ReturnType<typeof refuseHumanMotion> =>
    refuseHumanMotion(
      {
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.${field}`,
        value,
        reason,
        fix,
      },
      context.offset + start,
    );
  if (props.impulse !== undefined && props.push !== undefined)
    return refuse(
      "push",
      props.push,
      "an answer takes one push, stated as an impulse or as a speed",
      "state either the impulse or the push",
    );
  if (props.impulse !== undefined || props.push !== undefined)
    return {
      success: true,
      value: {
        time: start,
        ...(props.impulse === undefined ? {} : { impulse: props.impulse }),
      },
    };
  // The action's impulses, so one that lands as the answer starts is read
  // whether the film's sum of seconds puts it just before or just after.
  const landed: readonly IAutoMovieMotionHumanImpulse[] = (
    context.forces?.(0, end) ?? []
  ).filter(
    (force: IAutoMovieMotionHumanForce): force is IAutoMovieMotionHumanImpulse =>
      force.kind === "impulse",
  );
  const seconds = (force: IAutoMovieMotionHumanImpulse): number =>
    force.time - context.offset;
  const before: readonly number[] = landed
    .map(seconds)
    .filter((t: number): boolean => t <= start);
  const after: readonly number[] = landed
    .map(seconds)
    .filter((t: number): boolean => t > start);
  if (before.length === 0 && after.length === 0)
    return refuse(
      "impulse",
      undefined,
      "no push is stated and no impulse of the film lands on the body by the answer's end",
      "state the impulse or the push speed, or answer an impulse the film gives",
    );
  // The last to land by the start, or else the first after it.
  const chosen: number =
    before.length !== 0 ? Math.max(...before) : Math.min(...after);
  const impulse: IAutoMovieVector3 = landed
    .filter((force: IAutoMovieMotionHumanImpulse): boolean => seconds(force) === chosen)
    .reduce(
      (sum: IAutoMovieVector3, force: IAutoMovieMotionHumanImpulse): IAutoMovieVector3 =>
        AutoMovieCoreVector3.add(sum, force.impulse),
      { x: 0, y: 0, z: 0 },
    );
  return {
    success: true,
    value: { time: Math.max(start, chosen), impulse },
  };
}
