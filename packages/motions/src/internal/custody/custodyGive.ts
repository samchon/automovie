import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { readGripSocket } from "../grip/readGripSocket";
import { roundGripApproach } from "../grip/roundGripApproach";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHeldDigitTracks } from "../part-composition/prepareHeldDigitTracks";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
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
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const prop: string | undefined =
    props.prop ??
    (props.side === "left"
      ? context.entry.holds.left
      : context.entry.holds.right);
  if (prop === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: props.side,
      reason: `the ${props.side} hand holds nothing to give`,
      fix: "pick the prop up with the giving hand first",
    }, context.offset);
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
    return refuseHumanMotion({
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
    }, context.offset + opens);
  const located: ReturnType<typeof frameOf> = frameOf(
    context,
    props.meeting,
    context.offset + props.meeting.time,
  );
  if (!located.success) return located;
  const timing: ReturnType<typeof handoverContact> = handoverContact(
    props.phases,
    contact,
    props.meeting,
    context.offset,
  );
  if (!timing.success) return timing;
  const frame: IAutoMovieRigidTransform = located.value;
  const at: number = timing.value;
  const motionEnd: number = props.phases.end;
  if (opens < at || opens >= motionEnd)
    return refuseHumanMotion({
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
    }, context.offset + opens);
  let entryRotation: IAutoMovieQuaternion | undefined;
  const holding: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    props.side,
    prop,
    (rotation) => {
      entryRotation = rotation;
    },
  );
  if (!holding.success) return holding;
  const held: IAutoMovieMotionHumanHeld.IHeld = holding.value;
  const kept: boolean = outcome !== "transfer";
  const end: number = kept ? motionEnd : opens;
  const handle: IAutoMovieAffordance | undefined = !kept && props.stages === undefined
    ? held.affordances.find(
        (item: IAutoMovieAffordance): boolean => item.id === held.site,
      )
    : undefined;
  // The entered grip fixes the socket-to-prop transform. Leave a round
  // handle radially until the entire opened hand has room to turn away.
  let approach: IAutoMovieVector3 | undefined;
  let offer: IAutoMovieRigidTransform = frame;
  if (
    handle?.symmetry === "round" &&
    handle.grip === "power" &&
    handle.length !== undefined
  ) {
    const socket: ReturnType<typeof readGripSocket> = readGripSocket(
      context.body,
      props.side,
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(
        held.frame.rotation,
        handle.frame.rotation,
      ),
      { x: 1, y: 0, z: 0 },
    );
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.add(socket.point, held.frame.position),
      AutoMovieCoreQuaternion.rotateVector(
        held.frame.rotation,
        handle.frame.translation,
      ),
    );
    approach = roundGripApproach(point, axis, socket.aligned);
    // A free turn about an upright handle need not spin the object from
    // its carrying attitude to the meeting frame. Keep the meeting point
    // and level the entered socket with the shortest swing.
    if (entryRotation !== undefined && props.orientation === "upright")
      offer = {
        position: frame.position,
        rotation: AutoMovieCoreQuaternion.multiply(entryRotation, socket.aligned),
      };
  }
  const upright: ReturnType<typeof prepareCustodyOffer> | undefined =
    props.orientation === "upright"
      ? prepareCustodyOffer(context.body, held, offer, end)
      : undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    ...(approach === undefined ? {} : { approach, retreat: context.body.measure.hand }),
    effector: { type: "hand", side: props.side, surface: "grip" },
    target: { type: "world", transform: upright?.frame ?? frame },
    align: "frame",
    track: "frozen",
  };
  const reached: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(context, {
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
  });
  if (!reached.success) return reached;
  const opened: ReturnType<typeof AutoMovieMotionHumanHand.shape> | undefined = kept
    ? undefined
    : AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side: props.side,
        shape: approach === undefined ? "relaxed" : "flat",
        start: release,
      });
  if (opened?.success === false)
    return withContactWarnings(opened, located, timing, holding, reached);
  const entered: ReturnType<typeof humanHeldHold> = humanHeldHold(
    context,
    held,
  );
  const value: ReturnType<typeof joinHumanParts> = joinHumanParts([
    ...reached.value.base,
    reached.value.part,
    ...(opened === undefined ? [] : [
      prepareHumanPart({ tracks: prepareHeldDigitTracks(entered.fingers, motionEnd) }),
      opened.value,
    ]),
    prepareHumanPart({
      tracks: upright === undefined ? [] : [upright.level],
      events:
        kept || props.phases.events().some((event) => event.name === "release")
          ? []
          : [{ name: "release", time: opens }],
      contacts: [humanCustodyGrip(props.side, prop, 0, end / motionEnd)],
      defaults: [overlap.use],
      holds: kept ? [entered] : [],
    }),
  ]);
  return withContactWarnings(
    { success: true, value },
    located,
    timing,
    holding,
    reached,
    opened,
  );
}
