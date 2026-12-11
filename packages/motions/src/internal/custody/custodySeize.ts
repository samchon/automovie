import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { transferEvent } from "./transferEvent";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Take a prop from a partner who does not give it: the taker's grip closes at
 * `at` and the holder's hand opens at the same instant, so the prop has one
 * owner throughout.
 */
export function custodySeize<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ISeize<Instant>,
): ReturnType<typeof AutoMovieMotionHumanGrip.on<Instant>> {
  const time: number = props.phases.time(props.time);
  const film: number = context.offset + time;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const holder: string | undefined = reader.holderAt === undefined
    ? reader.prop.held?.subject
    : reader.holderAt(film)?.subject;
  if (holder !== props.from || props.from === context.subject)
    throw createHumanMotionAbort({
      kind: "participant",
      axis: "from",
      value: props.from,
      reason: `${props.from} does not hold "${props.prop}" at ${film} s`,
      fix: "place the transfer while that partner holds the prop",
    });
  if (context.entry.holds[props.hand] !== undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "hand",
      value: props.hand,
      reason: `the ${props.hand} hand already holds ${context.entry.holds[props.hand]}`,
      fix: "free the taking hand before the transfer",
    });
  const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
  const from: string | undefined = reader.prop.held?.subject === props.from
    ? reader.prop.held.site
    : undefined;
  const site: IAutoMovieAffordance | undefined = sites.find(
    (site: IAutoMovieAffordance): boolean =>
      site.id !== from && (props.grip === undefined ? site.grip !== undefined : site.grip === props.grip),
  ) ?? sites.find(
    (site: IAutoMovieAffordance): boolean => site.grip !== undefined,
  ) ?? sites[0];
  if (site === undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the prop has no taking site",
      fix: "declare a grip site on the prop",
    });
  const grip = AutoMovieMotionHumanGrip.on(context, {
      phases: props.phases,
      target: { type: "site", entity: props.prop, site: site.id },
      side: props.hand,
      time: props.time,
      take: true,
      ...(props.grip === undefined ? {} : { grip: props.grip }),
  });
  if (!grip.success) return grip;
  return { ...grip, value: joinHumanParts([
    grip.value,
    prepareHumanPart({
      events: transferEvent(props.phases.events(), "taken", time),
    }),
  ]) };
}
