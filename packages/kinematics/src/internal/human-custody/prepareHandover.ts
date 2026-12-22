import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { attitudeTrace } from "../body-solve/attitudeTrace";
import { nearestTurn } from "../body-solve/nearestTurn";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { placeMeeting } from "../human-goals/placeMeeting";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { gripFrame } from "./gripFrame";
import { gripFreedom } from "./gripFreedom";
import { gripMount } from "./gripMount";
import { heldFrame } from "./heldFrame";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IGripWindow } from "./IGripWindow";
import type { IHold } from "./IHold";
import { prepareApproach } from "./prepareApproach";
import { prepareEasyHand } from "./prepareEasyHand";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";
import { regripEntered } from "./regripEntered";
import { selectGrip } from "./selectGrip";
import { stagedSpans } from "./stagedSpans";

type Give = Extract<IHumanAction.Part, { type: "custodyGive" }>;
type Receive = Extract<IHumanAction.Part, { type: "custodyReceive" }>;
/**
 * Pass a prop from one hand to another performer's.
 *
 * Where no place is declared for the meeting, neither body is placed for the
 * other: the giver only passes near the middle between the two, and the receiver
 * takes the prop where the giver's hand then holds it.
 */
export function prepareHandover(
  context: ICustodyAction,
  givePart: Give,
  receiveRow: Reader.IAction,
  receivePart: Receive,
  hold: IHold,
  custody: Reader.ICustody[],
  close: (hold: IHold, time: number) => void,
  terminal: number,
): IAutoMovieResult<{ readonly receiverHold?: IHold }, IAutoMovieCompilerFinding, null> {
  const { row: giveRow, times: giveTimes, props, rigs, arms, base } = context;
  const { prop, side: giveSide, meeting } = givePart.props;
  if (prop === undefined) {
    return motionFailure("motion.custody", "service", giveRow.action,
      "a staged prop for handover", "A mimed pass has no prop custody to transfer.");
  }
  const outcome = givePart.props.outcome ?? "transfer";
  const recvOutcome = receivePart.props.outcome ?? "transfer";
  if (receivePart.props.prop !== prop || recvOutcome !== outcome) {
    return motionFailure("motion.custody", "conflict", prop,
      "matching handover prop and outcome across both roles",
      "The giver and receiver disagree on the handover prop or outcome.");
  }
  // The giving hand goes back to where it entered, and so does a hand that takes nothing.
  if (givePart.props.stages?.length)
    return motionFailure("motion.custody", "service", "stages", "a giver without stages after the handover",
      "No law moves the giving hand through further stages.", ["stages"]);
  if (outcome !== "transfer" && receivePart.props.stages?.length)
    return motionFailure("motion.custody", "service", "stages", "stages after a transfer alone",
      "The receiver takes nothing that further stages could move.", ["stages"]);
  if (givePart.props.orientation === "upright")
    return motionFailure("motion.custody", "service", "orientation", "a prop that turns with the hand",
      "No law keeps the prop level on its way to the meeting.", ["orientation"]);
  const recvTimes = new Map(receiveRow.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const giveStart = giveRow.entry;
  const giveContact = giveTimes.get(givePart.props.time ?? "contact");
  const giveRelease = giveTimes.get(givePart.props.release ?? "release");
  const giveEnd = giveRow.interval.end;
  const recvStart = receiveRow.entry;
  const recvContact = recvTimes.get(receivePart.props.time ?? "contact");
  const recvRelease = recvTimes.get(receivePart.props.release ?? "release");
  const recvEnd = receiveRow.interval.end;
  if (giveContact === undefined || giveRelease === undefined ||
      recvContact === undefined || recvRelease === undefined ||
      giveStart > giveContact || giveContact > giveRelease || giveRelease > giveEnd ||
      recvStart > recvContact || recvContact > recvRelease || recvRelease > recvEnd) {
    return motionFailure("motion.custody", "timing", prop,
      "ordered handover approach, contact, release and withdrawal instants",
      "The handover clock is incomplete or reversed.");
  }
  if (!hold.grips.some((g) => g.side === giveSide && g.start <= giveStart)) {
    return motionFailure("motion.custody", "reference", prop,
      "a held prop in the giving hand", "The giving hand does not hold this prop at entry.");
  }
  const giveOwnerStart = base(giveRow.performer, { filmSecond: giveStart });
  const giveOwnerContact = base(giveRow.performer, { filmSecond: giveContact });
  let entryPose = giveOwnerStart && heldFrame(hold, giveOwnerStart, giveStart, rigs);
  if (!giveOwnerStart || !giveOwnerContact || !entryPose) {
    return motionFailure("motion.custody", "reference", prop,
      "a posed giver across the handover", "The giving hand has no measured frame.");
  }
  const giveRig = rigs.get(giveRow.performer);
  const giveSocket = giveRig?.sites.get(giveSide === "left" ? "gripLeft" : "gripRight");
  if (!giveRig || !giveSocket || giveSocket.bone !== `${giveSide}Hand`) {
    return motionFailure("motion.custody", "reference", giveSide,
      "a measured grip socket on the giving hand", "The giving hand has no registered grip socket.");
  }

  const share = (meeting.frames.giver ?? Object.values(meeting.frames)[0])?.meeting;
  if (!share || "elbows" in share) {
    return motionFailure("motion.custody", "service", prop,
      "an ordinary handover meeting", "The handover meeting has no supported placement law.");
  }
  const [roleA, roleB] = share.roles;
  if (!roleA || !roleB) {
    return motionFailure("motion.custody", "reference", prop,
      "two meeting roles", "The handover meeting does not name both participants.");
  }
  const giverRole = roleA.subject === giveRow.performer ? roleA : roleB;
  const recvRole = giverRole === roleA ? roleB : roleA;

  let offered: Frame;
  if (share.at) {
    const resolved = context.resolve(share.at, entryPose, prop, giveOwnerContact, giveContact);
    if (!resolved.success) return resolved;
    offered = resolved.value;
  } else {
    const goalCtx: IGoalContext = {
      rigs,
      props,
      declarations: new Map(props.declarations.map((p) => [p.id, p])),
      actors: new Set([giveRow.performer, receiveRow.performer]),
      driven: new Map(),
      terminal,
      base,
    };
    const placement: Pick<IAutoMovieMotionHumanMeeting.ISharePlacement, "roll"> & {
      readonly height: NonNullable<IAutoMovieMotionHumanMeeting.ISharePlacement["height"]>;
      readonly facing: NonNullable<IAutoMovieMotionHumanMeeting.ISharePlacement["facing"]>;
    } = {
      height: share.placement?.height ?? "waist",
      facing: share.placement?.facing ?? "medial",
      ...(share.placement?.roll !== undefined ? { roll: share.placement.roll } : {}),
    };
    const placed = placeMeeting(goalCtx, giveContact, placement, giverRole, recvRole, "grip");
    if (!placed) {
      return motionFailure("motion.custody", "reach", prop,
        "two reachable hands on the handover band",
        "The handover needs two measured arms and a shared reachable height band.");
    }
    // The prop stays upright. It faces the way that is easiest for the hand that offers it.
    const { position } = placed[0];
    const grip = hold.grips.find((g) => g.side === giveSide)!;
    const turn = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const hand = giveRig.human ? prepareEasyHand(giveRig, giveSide)?.(giveOwnerContact, position) : null;
    const socket = hand && Q.multiply(hand, giveSocket.frame.rotation);
    offered = { position, rotation: socket ? turn(nearestTurn((degrees) =>
      attitudeTrace(Q.multiply(turn(degrees), grip.local.rotation), socket), -180, 180)) : Q.identity() };
  }
  const regripped = regripEntered(context, hold, giveOwnerStart, [{ time: giveContact, pose: offered }]);
  if (!regripped.success) return regripped;
  if (regripped.value) entryPose = heldFrame(hold, giveOwnerStart, giveStart, rigs)!;
  const lead: IGripWindow = hold.grips.find((g) => g.side === giveSide)!;
  // Where no place is declared, the two hands settle it between them.
  const meets: IAutoMovieMotionInterval[] = share.at ? [{ start: giveContact, end: giveRelease }] : [];
  const giveKeys: IFrameKey[] = [
    ...(giveStart < giveContact ? [{ time: giveStart, pose: entryPose }] : []),
    { time: giveContact, pose: offered },
    ...(giveContact < giveRelease ? [{ time: giveRelease, pose: offered }] : []),
  ];

  if (outcome === "decline" || outcome === "withdraw") {
    if (giveEnd > giveRelease) giveKeys.push({ time: giveEnd, pose: entryPose });
    const moved = prepareHoldPath(hold, giveRow, giveKeys, false, base, meets);
    if (!moved.success) return moved;
    hold.requiredUntil = Math.max(hold.requiredUntil, giveEnd);

    if (outcome === "withdraw" && recvStart < recvContact && recvContact < recvEnd) {
      const recvSide = receivePart.props.side;
      const recvStartOwner = base(receiveRow.performer, { filmSecond: recvStart });
      const recvContactOwner = base(receiveRow.performer, { filmSecond: recvContact });
      const recvEndOwner = base(receiveRow.performer, { filmSecond: recvEnd, side: "left" });
      const openGrip = recvStartOwner && gripFrame(rigs, recvStartOwner, recvSide);
      const closeGrip = recvEndOwner && gripFrame(rigs, recvEndOwner, recvSide);
      const shoulder = recvContactOwner?.bones?.[Index[`${recvSide}UpperArm`]];
      const recvRig = rigs.get(receiveRow.performer);
      const tip = recvRig && recvStartOwner?.bones &&
        rigSite(recvRig, recvStartOwner.bones, recvSide === "left" ? "middleTipLeft" : "middleTipRight");
      if (!recvContactOwner || !recvStartOwner || !openGrip || !closeGrip || !shoulder || !tip)
        return motionFailure("motion.custody", "reference", recvSide, "a measured arm, grip and fingertip of the receiver",
          "The hand that stops short of the prop has no measured reach.");
      // The fingers reach beyond the grip, so the hand stops where their tips come to the prop.
      const short: number = V.distance(Rigid.preparePoint(recvStartOwner.root)(tip.position), openGrip.position);
      const handle = receivePart.props.site === undefined ? undefined : props.sites.get(prop)?.get(receivePart.props.site);
      const aim = handle ? Rigid.preparePoint(offered)(handle.position) : offered.position;
      const away = V.subtract(Rigid.preparePoint(recvContactOwner.root)(shoulder.worldPosition), aim);
      const distance: number = V.length(away);
      const stop: Frame = { rotation: openGrip.rotation,
        position: distance ? V.addScaled(aim, away, Math.min(1, short / distance)) : aim };
      const read = prepareRigidPath([{ time: recvStart, pose: openGrip }, { time: recvContact, pose: stop },
        { time: recvEnd, pose: closeGrip }])!;
      arms.push({ performer: receiveRow.performer, side: recvSide, action: receiveRow.action,
        start: recvStart, end: recvEnd, kept: [], at: (instant) => read(instant.filmSecond) });
    }
    return { success: true, value: {} };
  }

  // Transfer outcome: giver brings prop to meeting, holds through release, then returns empty hand.
  const movedGive = prepareHoldPath(hold, giveRow, giveKeys, false, base, meets);
  if (!movedGive.success) return movedGive;
  close(hold, giveRelease);

  if (giveEnd > giveRelease) {
    const giveExitOwner = base(giveRow.performer, { filmSecond: giveEnd, side: "left" });
    const exitGrip = giveExitOwner && gripFrame(rigs, giveExitOwner, giveSide);
    if (!exitGrip) {
      return motionFailure("motion.custody", "reference", giveSide,
        "a return posture for the giving hand", "The giving hand has no exit frame.");
    }
    const readBack = prepareRigidPath([
      { time: giveRelease, pose: Rigid.prepareCompose(offered)(lead.local) },
      { time: giveEnd, pose: exitGrip },
    ])!;
    arms.push({
      performer: giveRow.performer, side: giveSide, action: giveRow.action,
      start: giveRelease, end: giveEnd, kept: [],
      at: (instant) => readBack(instant.filmSecond),
      terms: ({ filmSecond }) => ({ span: null, on: null, free: gripFreedom(giveRow.performer, prop, lead,
        (giveEnd - filmSecond) / (giveEnd - giveRelease)) }),
    });
  }

  // Receiver grasps the named free site at recvContact and executes any post-take stages.
  const recvSide = receivePart.props.side;
  const recvSite = receivePart.props.site;
  if (!recvSite) {
    return motionFailure("motion.custody", "reference", prop,
      "a receiving handle site on the prop", "The receiver must name a handle to grasp.");
  }
  const rawRecv = props.sites.get(prop)?.get(recvSite);
  const recvSocketName = recvSide === "left" ? "gripLeft" : "gripRight";
  const recvRig = rigs.get(receiveRow.performer);
  const recvGrip = recvRig?.sites.get(recvSocketName);
  if (!rawRecv || !recvRig || !recvGrip || recvGrip.bone !== `${recvSide}Hand`) {
    return motionFailure("motion.custody", "reference", recvSite,
      "an oriented receiving handle and hand socket", "The receiving handle or grip socket is missing.");
  }
  const recvOwnerContact = base(receiveRow.performer, { filmSecond: recvContact });
  const recvOwnerRelease = base(receiveRow.performer, { filmSecond: recvRelease });
  if (!recvOwnerContact || !recvOwnerRelease) {
    return motionFailure("motion.custody", "reference", receiveRow.performer,
      "a posed receiver across the handover", "The receiver has no measured posture.");
  }
  const recvContext: ICustodyAction = { ...context, row: receiveRow, times: recvTimes };
  const recvAff = props.participants?.get(prop)?.affordances?.find((a) => a.id === recvSite);
  const { stages } = receivePart.props;
  const staged = prepareHeldStages(recvContext, recvOwnerRelease, prop, offered, recvRelease, stages,
    recvAff?.kind === "handle" && recvAff.symmetry === "none" ? recvSite : undefined);
  if (!staged.success) return staged;
  const choice = selectGrip({ context: recvContext, rig: recvRig, owner: recvOwnerContact, side: recvSide, prop,
    site: recvSite, handle: rawRecv, middle: false,
    keys: [...(recvContact < recvRelease ? [{ time: recvContact, pose: offered }] : []), ...staged.value] });
  if (!choice.success) return choice;
  const taking: IGripWindow = { side: recvSide, site: recvSite, ...choice.value, start: recvContact, end: terminal };
  const on = gripMount(giveRow.performer, prop, lead);
  const approached = prepareApproach(recvContext, recvSide, recvStart, recvContact,
    Rigid.prepareCompose(offered)(taking.local), recvOwnerContact, undefined,
    { free: gripFreedom(receiveRow.performer, prop, taking, 1), span: null, on });
  if (!approached.success) return approached;

  const receiverHold: IHold = {
    index: custody.length, prop, performer: receiveRow.performer, grips: [taking], paths: [], requiredUntil: recvEnd,
  };
  // Until the giver lets go the prop stays in that hand, and then it follows its new one.
  if (recvContact < recvRelease) {
    const shared: IFrameKey[] = [{ time: recvContact, pose: offered }, { time: recvRelease, pose: offered }];
    const both = prepareHoldPath(receiverHold, receiveRow, shared, false, base, [{ start: recvContact, end: recvRelease }], on);
    if (!both.success) return both;
  }
  const keys: IFrameKey[] = staged.value.map((key) => key.carrySocket
    ? { ...key, pose: Rigid.prepareParent(taking.local)(key.carrySocket) } : key);
  const alone = prepareHoldPath(receiverHold, receiveRow, keys, false, base, stagedSpans(stages, recvTimes));
  if (!alone.success) return alone;
  custody.push({
    interval: { start: recvContact, end: terminal },
    prop,
    carrier: receiveRow.performer,
    site: recvSocketName,
    bone: recvGrip.bone,
    moving: false,
    frame: Rigid.inverse(taking.local),
  });
  return { success: true, value: { receiverHold } };
}
