import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { transferEvent } from "./transferEvent";

/**
 * Let a partner take a held prop: the holding hand opens at the instant the
 * partner's `seize` closes, read from the partner's placed plan.
 */
export function custodyCede<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ICede<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const time: number = props.phases.time(props.time);
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const film: number = context.offset + time;
  const placed: IAutoMovieMotionHumanPropReader.IHolder | undefined =
    reader.holderAt?.(film);
  const side: AutoMovieHumanSide | undefined = placed?.subject === context.subject
    ? placed.side
    : context.entry.holds.left === props.prop
      ? "left"
      : context.entry.holds.right === props.prop
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "neither hand holds the prop to release",
      fix: "enter the transfer holding the prop",
    });
  if (
    props.to === context.subject ||
    reader.gripClosesAt?.(props.to, film) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "to",
      value: props.to,
      reason: `${props.to} has no placed grip closing on "${props.prop}" at ${film} s`,
      fix: "place the partner's take first and match its closure second",
    });
  return joinHumanParts([
    AutoMovieMotionHumanHand.shape(context, {
      phases: props.phases,
      side,
      shape: "relaxed",
      start: props.time,
    }),
    prepareHumanPart({
      contacts: [
        humanCustodyGrip(side, props.prop, 0, time / props.phases.end, true),
      ],
      events: transferEvent(props.phases.events(), "released", time),
    }),
  ]);
}
