import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanIntercept } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import { prepareHumanInterceptCapture } from "../capture/prepareHumanInterceptCapture";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";

/**
 * Take a prop by its spherical grip out of flight with one hand.
 */
export function interceptTake<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ITake<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const {
    phases,
    meeting,
    prop,
  }: IAutoMovieMotionHumanIntercept.ITake<Instant> = props;
  const time: number = phases.time(props.time);
  if (time !== meeting.time)
    return refuseHumanMotion({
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
    }, context.offset + time);
  const start: number = phases.time(props.start);
  if (start >= time)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "start",
      value: start,
      reason: "the hand needs an approach before closure",
      fix: "start approaching the ball before the meeting",
    }, context.offset + start);
  const end: number =
    props.end === undefined ? phases.end : phases.time(props.end);
  if (end <= time)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "until",
      value: end,
      reason: "the give needs time after closure",
      fix: "end the give after the meeting",
    }, context.offset + time);
  const sides: readonly AutoMovieHumanSide[] = props.sides ?? [meeting.side];
  if (
    sides.length === 0 ||
    sides.some(
      (side: AutoMovieHumanSide, i: number): boolean => sides.indexOf(side) !== i,
    )
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: "sides",
      value: sides,
      reason: "the catch needs at least one hand and each hand occurs once",
      fix: "name the receiving hand once, or omit sides to use the meeting's hand",
    }, context.offset);
  for (const [i, side] of sides.entries()) {
    const held: string | undefined = context.entry.holds[side];
    if (held !== undefined)
      return refuseHumanMotion({
        kind: "channel",
        axis: `sides[${i}]`,
        value: side,
        reason: `the ${side} hand enters holding ${held}`,
        fix: "free the receiving hand before the catch",
      }, context.offset);
  }
  const stages: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
    props.stages ?? [];
  for (const [i, stage] of stages.entries())
    if (phases.time(stage.start) <= time)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `stages[${i}].start`,
        value: stage.start,
        reason: "a stage of the held ball starts after the closure",
        fix: "place the stage after the meeting",
      }, context.offset + time);
  const reader: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, prop, time);
  if (!reader.success) return reader;
  const capture: ReturnType<typeof prepareHumanInterceptCapture> =
    prepareHumanInterceptCapture(
      context,
      reader.value,
      prop,
      meeting,
      context.offset + time,
      context.offset + start,
      sides.length,
    );
  if (!capture.success) return capture;
  const { caught, reader: incoming } = capture.value;
  const acquired: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(
    {
      ...context,
      prop: (subject: string): IAutoMovieMotionHumanPropReader =>
        subject === prop ? incoming : context.prop(subject),
    },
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
  const response: ReturnType<typeof AutoMovieMotionHumanIntercept.give> = AutoMovieMotionHumanIntercept.give(
    AutoMovieMotionHumanAuthoring.over(context, [grip]),
    {
      phases,
      sides,
      intercept: meeting,
      ...(props.end === undefined ? {} : { end: props.end }),
    },
  );
  const part: IAutoMovieMotionHumanPreparedPart = response.value === null
    ? grip
    : joinHumanParts([grip, response.value]);
  const value: IAutoMovieMotionHumanPreparedPart = {
    ...part,
    events: [...grip.events, { name: "caught", time }, ...(response.value?.events ?? [])],
    holds: grip.holds.map(
      (
        hold: IAutoMovieMotionHumanPreparedHold,
      ): IAutoMovieMotionHumanPreparedHold =>
        ({ ...hold, caught }),
    ),
  };
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(acquired.warnings ?? []),
    ...(response.warnings ?? []),
  ];
  return { ...response, value, ...(warnings.length === 0 ? {} : { warnings }) };
}
