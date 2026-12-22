import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { closeHand } from "../finger-closure/closeHand";
import type { IClosingHand } from "../finger-closure/IClosingHand";
import { bearsLoad } from "../human-action/bearsLoad";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { authoredFingers } from "./authoredFingers";
import { digitChains } from "./digitChains";
import { gripObstacle } from "./gripObstacle";
import type { IHandHold } from "./IHandHold";
import { openPalmThumb } from "./openPalmThumb";

interface ISpan {
  readonly performer: string;
  readonly side: AutoMovieHumanSide;
  readonly contact: Reader.IContact;
  readonly start: number;
  end: number;
}

/**
 * Prepare the fingers of every hand that holds or bears something and whose
 * fingers no author shapes.
 *
 * A hand that grips closes its fingers once, from where it is on the thing when
 * it takes hold. The grip is rigid, so the fingers stay as they are until it lets
 * go. A palm that bears lies flat. The hands close in the order in which they take
 * hold, so that of two hands that clasp the later one closes on the fingers of the
 * earlier.
 *
 * @param props.contacts Everything that the performers touch.
 * @param props.goals The ways of their limbs, which say when a hand sets out and when it is back.
 * @param props.hand The measured hand of a performer, null for one without measured fingers.
 * @param props.holds The holds of each performer, to which this adds.
 */
export function prepareHandHolds(props: {
  readonly context: Pick<IGoalContext, "rigs" | "props" | "actors">;
  readonly actions: readonly IHumanAction[];
  readonly contacts: readonly Reader.IContact[];
  readonly goals: readonly Pick<IGoalTrack, "performer" | "limb" | "start" | "end">[];
  readonly holds: Map<string, IHandHold[]>;
  hand(performer: string, side: AutoMovieHumanSide): IClosingHand | null;
  read(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
}): void {
  const { context, actions, contacts, goals, holds, hand, read } = props;
  const spans: ISpan[] = [];
  for (const contact of [...contacts].sort((a, b) => a.start - b.start)) {
    const { performer, part, start, end } = contact;
    const side: AutoMovieHumanSide | null = part === "leftHand" ? "left" : part === "rightHand" ? "right" : null;
    if (!side || !context.actors.has(performer) || !(gripping(contact) || flat(contact)) || start >= end ||
        authoredFingers(actions, performer, side).some((span) => span.start < end && start < span.end)) continue;
    const last: ISpan | undefined = spans.filter((span) => span.performer === performer && span.side === side).at(-1);
    // One hold that several actions carry on is still one hold.
    if (last && start <= last.end && same(last.contact, contact)) last.end = Math.max(last.end, end);
    else if (!last || end > last.end) spans.push({ performer, side, contact, start: last ? Math.max(last.end, start) : start, end });
  }
  for (const span of spans) {
    const { performer, side, contact, start, end } = span;
    const measured: IClosingHand | null = hand(performer, side);
    const rig = context.rigs.get(performer);
    if (!measured || !rig) continue;
    const list: IHandHold[] = holds.get(performer) ?? [];
    const before: IHandHold | undefined = list.filter((hold) => hold.side === side).at(-1);
    const next: ISpan | undefined = spans.find((other) => other !== span && other.performer === performer &&
      other.side === side && other.start >= end);
    const fingers = gripping(contact) ? grasp(span, measured) : flatHand(side, openPalmThumb(rig, side));
    if (!fingers) continue;
    const after: IHandHold | null = before && before.end === start ? before : null;
    const way: IAutoMovieMotionInterval = journey(goals, actions, span);
    const from: number = Math.max(way.start, before ? (before.end + start) / 2 : -Infinity);
    const until: number = Math.min(way.end, next ? (end + next.start) / 2 : Infinity);
    // What the hold before took and this one leaves alone opens again.
    const open: Map<IAutoMovieJointPose["bone"], IAutoMovieJointPose> = new Map(after?.open);
    const closed: Map<IAutoMovieJointPose["bone"], IAutoMovieJointPose> = new Map(after?.open);
    for (const joint of fingers.open) open.set(joint.bone, joint);
    for (const joint of fingers.closed) closed.set(joint.bone, joint);
    list.push({ side, start, end, from: after ? start : Math.min(from, start), until: Math.max(until, end),
      open, closed, leaving: closed, after });
    holds.set(performer, list);
  }

  /** The fingers round what a hand grips, null where it has no solid within their reach. */
  function grasp({ performer, side, contact, start }: ISpan, measured: IClosingHand) {
    const instant: Reader.IInstant = { filmSecond: start };
    const wrist = read(performer, instant);
    const bone = wrist?.bones?.[Index[`${side}Hand`]];
    if (!wrist || !bone) return null;
    const { support, counterpart } = contact;
    const prop = support.kind === "prop" ? support : null;
    const id: string | null = support.kind === "prop" || support.kind === "person" ? support.subject : counterpart;
    if (id === null) return null;
    const site: string | undefined = prop ? prop.point : support.kind === "person" && support.type === "region" ? support.region : undefined;
    const affordance = prop && context.props.participants?.get(id)?.affordances
      ?.find((item) => item.id === (prop.affordance ?? prop.point));
    // A zip and a button are worked between the thumb and the index finger.
    const fastens: boolean = actions.some(({ row, parts }) => row.performer === performer && row.action === contact.action &&
      parts.some((part) => part.type === "handFasten" && part.props.side === side));
    const grip: AutoMovieGripKind = prop?.materialParticle !== undefined || affordance?.kind === "rein" || fastens ? "precision"
      : affordance?.grip ?? "power";
    const thing = prop?.materialParticle !== undefined ? null : gripObstacle({
      context, hand: measured, performer, id, site, instant,
      wrist: Rigid.prepareCompose(wrist.root)(Rigid.bone(bone)),
      bone: support.kind === "person" && support.type === "bone" ? support.bone : undefined,
      read: (other) => read(other, instant),
      rests: (other, of) => !!holds.get(other)?.some((hold) => hold.side === of && hold.start <= start && start <= hold.end),
    });
    if (!thing && prop?.materialParticle === undefined && !fastens) return null;
    // Round a thing thinner than the hollow of a fist the fingers close all the way.
    return closeHand(measured, grip, thing);
  }
}

function gripping({ kind }: Reader.IContact): boolean {
  return kind === "grip";
}

/**
 * Whether a contact lays the palm of a hand on something. A light touch says so
 * by naming the palm. Without a name a hand that carries weight does.
 */
function flat(contact: Reader.IContact): boolean {
  return contact.kind === "bear" && (contact.region === "palmLeft" || contact.region === "palmRight" ||
    (contact.region === undefined && bearsLoad(contact)));
}

function flatHand(side: AutoMovieHumanSide, thumb: readonly IAutoMovieJointPose[] | undefined) {
  const straight: IAutoMovieJointPose[] = Object.values(digitChains(side)).flat()
    .map((bone) => ({ bone, flexion: 0, abduction: 0, twist: 0 }));
  const joints: readonly IAutoMovieJointPose[] = [...straight, ...thumb ?? []];
  return { open: joints, closed: joints };
}

/** Whether two contacts of a hand are the same hold on the same thing. */
function same(a: Reader.IContact, b: Reader.IContact): boolean {
  const subject = ({ support, counterpart }: Reader.IContact): string | null =>
    support.kind === "prop" || support.kind === "person" ? support.subject : counterpart;
  const point = ({ support }: Reader.IContact): string | undefined => support.kind === "prop" ? support.point : undefined;
  return gripping(a) === gripping(b) && subject(a) === subject(b) && point(a) === point(b);
}

/** When a hand sets out for a hold and when it is back from it. */
function journey(
  goals: readonly Pick<IGoalTrack, "performer" | "limb" | "start" | "end">[],
  actions: readonly IHumanAction[],
  { performer, side, contact, start, end }: ISpan,
): IAutoMovieMotionInterval {
  const own = goals.filter((goal) => goal.performer === performer && goal.limb === `${side}Arm`);
  const row = actions.find((action) => action.row.performer === performer && action.row.action === contact.action)?.row;
  const coming = own.filter((goal) => goal.start < start && start <= goal.end).map((goal) => goal.start);
  const going = own.filter((goal) => goal.start <= end && end < goal.end).map((goal) => goal.end);
  return {
    start: coming.length ? Math.max(...coming) : Math.min(start, row?.interval.start ?? start),
    end: going.length ? Math.min(...going) : Math.max(end, row?.interval.end ?? end),
  };
}
