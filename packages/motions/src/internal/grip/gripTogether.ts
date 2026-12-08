import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanSlot } from "../../authoring/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { propOf } from "./propOf";

/**
 * Closes both hands on distinct points of one prop handle, then releases them
 * together. Use it to brace a long handle with two hands while another
 * performer or the scene carries the prop. For two distinct sites, use one
 * {@link on} per site; for a prop carried by one hand, use `Custody.move` with
 * its optional `support`.
 */
export function gripTogether<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.ITogether<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const entity: string = propOf(props.target);
  const site: string = props.target.site;
  const length: number | undefined = context
    .prop(entity)
    .prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === site,
    )?.length;
  if (length === undefined || length <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target",
      value: site,
      reason: "two hands need a handle with a positive declared length",
      fix: "name the long handle both hands can share",
    });
  if (
    Math.abs(props.right - props.left) * length <
    context.body.measure.handBreadth
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "right",
      value: props.right,
      reason: "both hands need one hand breadth between their grip centres",
      fix: "move the hands farther apart or use a longer handle",
    });
  const left: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      ...props,
      side: "left",
      along: props.left,
      take: false,
      recourse: [],
    },
  );
  const right: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      ...props,
      side: "right",
      along: props.right,
      take: false,
      recourse: [],
    },
  );
  // Both hands close and open together, so one hand's events name both, and
  // the performer as a whole holds the handle's slot over the grip.
  return {
    ...joinHumanParts([left, right]),
    events: left.events,
    claims: AutoMovieMotionHumanSlot.claim(context, {
      phases: props.phases,
      entity,
      site,
      role: "grip",
      start: props.time,
      end: props.release,
    }).claims,
  };
}
