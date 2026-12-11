import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanIntercept } from "../../authoring/AutoMovieMotionHumanIntercept";
import { prepareHumanInterceptCapture } from "../capture/prepareHumanInterceptCapture";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Take a spherical sporting ball out of flight with one hand.
 */
export function interceptTake<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ITake<Instant>,
): ReturnType<typeof AutoMovieMotionHumanGrip.on<Instant>> {
  const {
    phases,
    meeting,
    prop,
  }: IAutoMovieMotionHumanIntercept.ITake<Instant> = props;
  const time: number = phases.time(props.time);
  if (time !== meeting.time)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "at",
      value: time,
      feasible: {
        kind: "range",
        minimum: meeting.time,
        maximum: meeting.time,
        unit: "s",
      },
      reason: `the closure at ${time} s must coincide with the meeting at ${meeting.time} s`,
      fix: "lay the closure phase on the solved meeting second",
    });
  const start: number = phases.time(props.start);
  if (start >= time)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "start",
      value: start,
      reason: "the hand needs an approach before closure",
      fix: "start approaching the ball before the meeting",
    });
  const end: number =
    props.end === undefined ? phases.end : phases.time(props.end);
  if (end <= time)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "until",
      value: end,
      reason: "the give needs time after closure",
      fix: "end the give after the meeting",
    });
  const sides: readonly AutoMovieHumanSide[] = props.sides ?? [meeting.side];
  if (
    sides.length === 0 ||
    sides.some(
      (side: AutoMovieHumanSide, i: number): boolean => sides.indexOf(side) !== i,
    )
  )
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "sides",
      value: sides,
      reason: "the catch needs at least one hand and each hand occurs once",
      fix: "name the receiving hand once, or omit sides to use the meeting's hand",
    });
  for (const [i, side] of sides.entries()) {
    const held: string | undefined = context.entry.holds[side];
    if (held !== undefined)
      throw createHumanMotionAbort({
        kind: "channel",
        axis: `sides[${i}]`,
        value: side,
        reason: `the ${side} hand enters holding ${held}`,
        fix: "free the receiving hand before the catch",
      });
  }
  const stages: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
    props.stages ?? [];
  for (const [i, stage] of stages.entries())
    if (phases.time(stage.start) <= time)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: `stages[${i}].start`,
        value: stage.start,
        reason: "a stage of the held ball starts after the closure",
        fix: "place the stage after the meeting",
      });
  const caught: IAutoMovieMotionPropHold.ICapture =
    prepareHumanInterceptCapture(
      context.prop(prop),
      prop,
      meeting,
      context.offset + time,
      context.offset + start,
      sides.length,
    );
  const acquired: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(
    context,
    {
      phases,
      target: { type: "site", entity: prop, site: "grip" },
      side: sides[0]!,
      start: props.start,
      time: props.time,
      take: true,
      stages,
    },
  );
  if (!acquired.success) return acquired;
  const grip: NonNullable<typeof acquired.value> = acquired.value;
  const response: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanIntercept.give(
    AutoMovieMotionHumanAuthoring.over(context, [grip]),
    {
      phases,
      sides,
      intercept: meeting,
      ...(props.end === undefined ? {} : { end: props.end }),
    },
  );
  const part: IAutoMovieMotionHumanPreparedPart =
    joinHumanParts([grip, response]);
  const value: IAutoMovieMotionHumanPreparedPart = {
    ...part,
    events: [...grip.events, { name: "caught", time }, ...response.events],
    holds: grip.holds.map(
      (hold: IAutoMovieMotionHumanPreparedHold): IAutoMovieMotionHumanPreparedHold =>
        ({ ...hold, caught }),
    ),
  };
  return { ...acquired, value };
}
