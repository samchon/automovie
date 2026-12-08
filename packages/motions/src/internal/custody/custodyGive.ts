import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { handoverContact } from "../partner-exchange/handoverContact";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { prepareCustodyOffer } from "../prop-custody/prepareCustodyOffer";
import { defaulted } from "./defaulted";
import { frameOf } from "./frameOf";

/**
 * Hands a held prop to another performer at a shared meeting, the giver's
 * half of a hand-over.
 */
export function custodyGive<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IGive<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const prop: string | undefined =
    props.prop ??
    (props.side === "left"
      ? context.entry.holds.left
      : context.entry.holds.right);
  if (prop === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.side,
      reason: `the ${props.side} hand holds nothing to give`,
      fix: "pick the prop up with the giving hand first",
    });
  const outcome: IAutoMovieMotionHumanCustody.IGive["outcome"] =
    props.outcome ?? "transfer";
  const contact: Instant = "contact" as Instant;
  const release: Instant = "release" as Instant;
  const opens: number = props.phases.time(release);
  const dwell: number = opens - props.meeting.time;
  const overlap: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "handover.overlap",
  );
  if (outcome === "transfer" && dwell < overlap.value - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "phases",
      value: dwell,
      feasible: {
        kind: "range",
        minimum: overlap.value,
        maximum: null,
        unit: "s",
      },
      reason:
        "the giver would open before the receiver's grip has held for the overlap",
      fix: "hold at the meeting at least the overlap before the release",
    });
  const frame: IAutoMovieRigidTransform = frameOf(context, props.meeting);
  const at: number = handoverContact(props.phases, contact, props.meeting);
  const motionEnd: number = props.phases.end;
  if (opens < at || opens >= motionEnd)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "phases",
      value: opens,
      feasible: {
        kind: "range",
        minimum: at,
        maximum: motionEnd,
        unit: "s",
        open: "maximum",
      },
      reason: "the offer needs time to retract after it ends",
      fix: "name release at or after contact and before the action ends",
    });
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    props.side,
    prop,
  );
  const kept: boolean = outcome !== "transfer";
  const end: number = kept ? motionEnd : opens;
  const upright: ReturnType<typeof prepareCustodyOffer> | undefined =
    props.orientation === "upright"
      ? prepareCustodyOffer(context.body, held, frame, end)
      : undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: props.side, surface: "grip" },
    target: { type: "world", transform: upright?.frame ?? frame },
    align: "frame",
    track: "frozen",
  };
  return joinHumanParts([
    AutoMovieMotionHumanReach.arm(context, {
      phases: props.phases,
      side: props.side,
      stages: [
        outcome === "withdraw"
          ? { type: "goal", goal, start: contact, touch: true }
          : { type: "goal", goal, start: contact, end: release, touch: true },
        ...(props.stages ?? []),
        // A hand emptied by the transfer comes down to hang at the side
        // instead of returning to where it held the prop.
        ...(kept || props.stages !== undefined
          ? []
          : [
              {
                type: "goal" as const,
                goal: {
                  effector: { type: "hand" as const, side: props.side, surface: "grip" as const },
                  target: { type: "place" as const, name: "hang" as const, side: props.side },
                },
                start: "end" as Instant,
              },
            ]),
      ],
      ...(kept || props.stages !== undefined ? { back: "end" as Instant } : {}),
    }),
    ...(kept
      ? []
      : [
          AutoMovieMotionHumanHand.shape(context, {
            phases: props.phases,
            side: props.side,
            shape: "relaxed",
            start: release,
          }),
        ]),
    prepareHumanPart({
      tracks: upright === undefined ? [] : [upright.level],
      events:
        kept || props.phases.events().some((event) => event.name === "release")
          ? []
          : [{ name: "release", time: opens }],
      contacts: [humanCustodyGrip(props.side, prop, 0, end / motionEnd)],
      defaults: [overlap.use],
      holds: kept ? [humanHeldHold(context, held)] : [],
    }),
  ]);
}
