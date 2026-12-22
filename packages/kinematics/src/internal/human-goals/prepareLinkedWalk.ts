import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHandOpening } from "../human-hand/prepareHandOpening";
import { motionFailure } from "../motion/motionFailure";
import { collectRefusals } from "../performance/collectRefusals";
import type { IRefusable } from "../performance/IRefusable";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IHoldApproach } from "./IHoldApproach";
import type { IPartnerHold } from "./IPartnerHold";
import type { IPreparedGoals } from "./IPreparedGoals";
import { joinedActions } from "./joinedActions";
import { partnerContact } from "./partnerContact";
import { placePartnerHolds } from "./placePartnerHolds";
import { prepareHoldApproach } from "./prepareHoldApproach";
import { readPartnerHolds } from "./readPartnerHolds";
import { shownSurface } from "./shownSurface";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * Join two performers at every touch that they declare while they move.
 *
 * A hand is a limb goal and any other part is a pin. Both belong on the
 * partner's own bone, so the gait of either body carries the touch and the two
 * bodies are solved together. Nothing is searched: a forearm over a shoulder and
 * the hands that hold it from below are three such places of one solve. Both
 * sides of a link are refused together.
 */
export function prepareLinkedWalk(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IRefusable<IPreparedGoals> {
  const refused = collectRefusals((action) => joinedActions(action, actions));
  const holds: IPartnerHold[] = [];
  for (const action of actions) {
    const read = readPartnerHolds(context, action, actions);
    if (read.success) holds.push(...read.value);
    else refused.add(action, read.errors);
  }
  // A touch of a refused link has no partner to be placed with.
  const unread = refused.failure();
  if (unread) return unread;
  const arms: IGoalTrack[] = [];
  const pins: IBodyPin[] = [];
  const contacts: Reader.IContact[] = [];
  for (const placed of placePartnerHolds(context, holds)) {
    const { source, mate, leads, at } = placed;
    const { row, hold, partner, own, on, hand, begin, arrival, departure, end } = source;
    const first = placed.refused ? motionFailure("motion.link", "service", hold.freedom?.type ?? null,
      "a turn about a declared line within ordered bounds", "The contact freedom needs another law.", [row.action, "freedom"])
      : at({ filmSecond: arrival });
    if (!first.success) {
      refused.add(actions.find((action) => action.row === row)!, first.errors);
      continue;
    }
    contacts.push(partnerContact(source));
    // What a partner's hand takes hold of stays with its own body.
    if (leads && !hand && mate!.hand && !placed.placed) continue;
    const joint: IJoint = {
      placed,
      id: `link:${row.performer}:${row.action}:${own.bone}:${partner}:${on.bone}:${arrival}`,
      mount: leads || (placed.placed && !mate) ? null : { performer: partner, bone: on.bone },
      exact: !leads || placed.placed,
      way: prepareHoldApproach(begin, arrival, departure, end, hand ? {
        normal: V.scale(Q.rotateVector(own.frame.rotation, UP), -1), distance: V.length(own.frame.position),
      } : null),
    };
    if (hand) arms.push(armOf(context, joint, hand));
    else pins.push(pinOf(context, joint));
    // Without a word from the partner, the touched part comes to the place as well.
    if (placed.placed && !mate) pins.push(touchedPin(context, joint));
  }
  const consumed = new Set<IHumanAction.Part>(actions.flatMap(({ parts }) => parts.filter(({ type }) => type === "meetingLink")));
  return refused.failure() ?? { success: true, value: { arms, pins, contacts, consumed } };
}

interface IJoint {
  readonly placed: placePartnerHolds.IPlaced;
  readonly id: string;
  /** The partner's bone that carries the place, null for a place in the world. */
  readonly mount: IBodyMount | null;
  /** Whether the touch keeps its place to the letter while it lasts. */
  readonly exact: boolean;
  readonly way: (filmSecond: number) => IHoldApproach;
}

function free({ placed: { motions }, id, way }: IJoint, filmSecond: number): IBodyFreedom[] {
  return motions.length ? [{ id, share: way(filmSecond).share, motions }] : [];
}

function armOf(context: IGoalContext, joint: IJoint, side: AutoMovieHumanSide): IGoalTrack {
  const { placed: { source, at }, mount, exact, way } = joint;
  const { row, own, hold, begin, arrival, departure, end } = source;
  const wrist = Rigid.prepareParent(own.frame);
  const opening = prepareHandOpening(context.rigs.get(row.performer), side, hold.kind === "bear" ? "flat" : null);
  return {
    performer: row.performer, action: row.action, limb: `${side}Arm`, start: begin, end, keys: [arrival, departure],
    terms: ({ filmSecond }) => filmSecond < begin || filmSecond > end ? null
      : { free: free(joint, filmSecond), span: null, on: mount },
    at(instant, owner) {
      const t: number = instant.filmSecond;
      if (t < begin || t > end) return { success: true, value: null };
      const tip = owner.bones?.[Index[`${side}Hand`]];
      const middle = owner.bones?.[Index[`${side}LowerArm`]];
      if (!tip || !middle) return motionFailure("motion.link", "reference", side, "a posed arm",
        "The linked hand has no measured bend plane.", [row.action]);
      const held = at(instant);
      if (!held.success) return held;
      const { share, touch, place } = way(t);
      const { position, rotation } = place(Rigid.prepareCompose(owner.root)(Rigid.bone(tip)), wrist(held.value));
      return { success: true, value: {
        point: position, rotation, bend: Rigid.preparePoint(owner.root)(middle.worldPosition),
        reach: touch && exact ? "exact" : "along",
        ...(touch ? { contact: own.frame.position, touch: true as const } : {}),
        ...(opening ? { fitted: opening(owner, share) } : {}),
      } };
    },
  };
}

function pinOf(context: IGoalContext, joint: IJoint): IBodyPin {
  const { placed: { source, at, turns }, mount, exact, way } = joint;
  const { row, own, begin, end } = source;
  return {
    performer: row.performer, action: row.action, bone: own.bone, local: own.frame, start: begin, end,
    at(instant) {
      const rest: Frame | null = shownSurface(context, row.performer, own, instant);
      const held = at(instant);
      if (!rest || !held.success) return null;
      const { touch, place } = way(instant.filmSecond);
      const { position, rotation } = place(rest, held.value);
      return { position, rotation: turns ? rotation : null, reach: touch && exact ? "exact" : "along",
        terms: { free: free(joint, instant.filmSecond), span: null, on: mount } };
    },
  };
}

/** The partner's surface under a touch whose place is declared. */
function touchedPin(context: IGoalContext, { placed: { source, at }, way }: IJoint): IBodyPin {
  const { row, partner, own, on, hand, begin, end } = source;
  return {
    performer: partner, action: row.action, bone: on.bone, local: on.frame, start: begin, end,
    at(instant) {
      const rest: Frame | null = shownSurface(context, partner, on, instant);
      const held = at(instant);
      if (!rest || !held.success) return null;
      const { touch, place } = way(instant.filmSecond);
      return { position: place(rest, held.value).position, rotation: null, reach: touch ? "exact" : "along",
        // A hand that holds its place carries what it has taken hold of.
        terms: { free: [], span: null, on: touch && hand ? { performer: row.performer, bone: own.bone } : null } };
    },
  };
}
