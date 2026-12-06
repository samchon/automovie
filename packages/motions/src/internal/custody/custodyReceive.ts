import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCustody, IAutoMovieMotionHumanPreparedPart, IAutoMovieRigidTransform, IAutoMovieMotionHumanDefault, IAutoMovieMotionHumanProp } from "@automovie/interface";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { handoverContact } from "../partner-exchange/handoverContact";

import { frameOf } from "./frameOf";
import { defaulted } from "./defaulted";
import { IDENTITY } from "./IDENTITY";

/**
 * Takes a prop a partner hands over at a shared meeting, the receiver's half
 * of a hand-over: the hand grips the prop's free site at the receiver's
 * contact frame and takes custody as the digits close.
 */
export function custodyReceive<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IReceive<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const outcome: IAutoMovieMotionHumanCustody.IReceive["outcome"] =
    props.outcome ?? "transfer";
  const contact: Instant = "contact" as Instant;
  const frame: IAutoMovieRigidTransform = frameOf(context, props.meeting);
  const at: number = handoverContact(props.phases, contact, props.meeting);
  if (outcome === "decline") return prepareHumanPart({});
  if (outcome === "withdraw" || props.prop === undefined) {
    const short: IAutoMovieMotionHumanDefault.INumbered | undefined =
      outcome === "withdraw"
        ? defaulted(context, "place.setback")
        : undefined;
    return joinHumanParts([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: props.side, surface: "grip" },
              target: {
                type: "offset",
                of: { type: "world", transform: frame },
                transform: {
                  position: { x: 0, y: short?.value ?? 0, z: 0 },
                  rotation: IDENTITY.rotation,
                },
              },
              align: "frame",
              track: "frozen",
            },
            start: contact,
            touch: true,
          },
        ],
        back: "end" as Instant,
      }),
      prepareHumanPart({ defaults: short === undefined ? [] : [short.use] }),
    ]);
  }
  if (
    props.site === undefined ||
    !AutoMovieMotionHumanFrame.affords(context, {
      prop: props.prop,
      sites: [props.site],
      time: at,
    })
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "site",
      value: props.site ?? props.prop,
      reason: "a received prop needs a declared site for the hand to grip",
      fix: "name the prop's free site the receiving hand takes",
    });
  const occupied: string | undefined = context.entry.holds[props.side];
  if (occupied !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "side",
      value: props.side,
      reason: `the receiving hand already holds ${occupied}`,
      fix: "free the receiving hand before the exchange",
    });
  const offered: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
  if (offered.fixed === true || offered.motion !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the offered prop's own placement would override the receiving grip",
      fix: "offer a movable prop whose displayed frame can follow the receiving hand",
    });
  const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      phases: props.phases,
      target: { type: "site", entity: props.prop, site: props.site },
      side: props.side,
      time: contact,
      take: true,
      ...(props.stages === undefined ? {} : { stages: props.stages }),
    },
  );
  return joinHumanParts([
    grip,
    prepareHumanPart({
      events: props.phases.events().some((event) => event.name === "taken")
        ? []
        : [{ name: "taken", time: props.phases.end }],
    }),
  ]);
}
