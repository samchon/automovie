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
 * the film's first impulse to land on the performer within the answer meets
 * it where it lands, summed with any landing on the same second. Whether an
 * impulse lands within the answer is the force reader's one decision on the
 * film's seconds, the answer holding its start and not its end, so an impulse
 * is answered by the one span that holds it.
 *
 * @param context The performer.
 * @param props The stated impulse or push, if any.
 * @param start The answer's start, action seconds.
 * @param end The answer's end, action seconds.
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
  const impulses = (from: number, to: number): IAutoMovieMotionHumanImpulse[] =>
    (context.forces?.(from, to) ?? []).filter(
      (force: IAutoMovieMotionHumanForce): force is IAutoMovieMotionHumanImpulse =>
        force.kind === "impulse",
    );
  const landed: readonly IAutoMovieMotionHumanImpulse[] = impulses(start, end);
  if (landed.length === 0) {
    // An impulse earlier in the action is named, since it is not answered.
    const earlier: readonly number[] = impulses(0, start).map(
      (force: IAutoMovieMotionHumanImpulse): number => force.time,
    );
    return refuse(
      "impulse",
      earlier.length === 0 ? undefined : Math.max(...earlier),
      earlier.length === 0
        ? "no push is stated and no impulse of the film lands on the body within the answer"
        : `no push is stated and the film's impulse lands at ${Math.max(...earlier)} s, before the answer starts`,
      "state the impulse or the push speed, or start the answer where the film's impulse lands",
    );
  }
  const first: number = Math.min(
    ...landed.map((force: IAutoMovieMotionHumanImpulse): number => force.time),
  );
  const impulse: IAutoMovieVector3 = landed
    .filter((force: IAutoMovieMotionHumanImpulse): boolean => force.time === first)
    .reduce(
      (sum: IAutoMovieVector3, force: IAutoMovieMotionHumanImpulse): IAutoMovieVector3 =>
        AutoMovieCoreVector3.add(sum, force.impulse),
      { x: 0, y: 0, z: 0 },
    );
  // The reader holds the landing within the answer; taking the offset back
  // off the film second may round it below the start it was found after.
  return {
    success: true,
    value: { time: Math.max(start, first - context.offset), impulse },
  };
}
