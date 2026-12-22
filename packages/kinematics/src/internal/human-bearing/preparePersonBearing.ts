import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { IHumanAction } from "../human-action/IHumanAction";
import { bodyPart } from "../human-goals/bodyPart";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRide } from "../human-ride/IRide";
import type { RideRoot } from "../human-ride/RideRoot";
import { massCentre } from "../human-support/massCentre";
import { motionFailure } from "../motion/motionFailure";
import type { ICouple } from "./ICouple";
import type { IPosedBody } from "./IPosedBody";
import { prepareBorneBody } from "./prepareBorneBody";
import { prepareCoupleHand } from "./prepareCoupleHand";
import { readCouples } from "./readCouples";
import { readCoupleHands } from "./readCoupleHands";
import { shareWeight } from "./shareWeight";
import { waitingHand } from "./waitingHand";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * State every body that is borne on others: where it rides, who holds it with
 * which hand, and how many kilograms rest on whom.
 *
 * The keys place the body on the reference of its bearers. Each hold belongs on
 * the bone that it closes on, so the common solve moves both bodies until all of
 * them close and the bearers stand under the weight. Nothing is searched here
 * and no reach, balance or clearance is judged.
 */
export function preparePersonBearing(
  actions: readonly IHumanAction[], context: IGoalContext,
): IAutoMovieResult<IRide, IAutoMovieCompilerFinding, null> {
  const read = readCouples(context, actions);
  if (!read.success) return read;
  const spans = new Map<string, RideRoot[]>();
  const arms: IGoalTrack[] = [];
  const pins: IBodyPin[] = [];
  const contacts: Reader.IContact[] = [];
  const terms = new Map<Reader.IContact, IBodyTerms>();
  const loads = new Map<string, IBodyLoad[]>();
  const unbalanced = new Map<string, Reader.IAction["interval"][]>();
  for (const couple of read.value) {
    const { borne, row, bearers, extra, from, start, end, to } = couple;
    if (!row) {
      for (const bearer of bearers) for (const [i, side] of (["left", "right"] as const).entries()) {
        const place = bearer.key.holds[i]?.place;
        const rig = context.rigs.get(bearer.performer);
        if (place && rig) arms.push(waitingHand(rig, bearer, side, place, couple));
      }
      continue;
    }
    const fail = (reason: string, kind: "reference" | "service" = "reference") => motionFailure("motion.bearPerson", kind, borne,
      "measured bodies and one share of the weight for each bearer", reason, [row.action]);
    // A body that is down stays there until it moves by itself.
    const until: number = Math.min(context.terminal, ...actions.flatMap(({ row: next }) =>
      next.performer === borne && next.overlay === null && next.interval.start >= to && next !== row ? [next.interval.start] : []));
    const prepared = prepareBorneBody(context, couple, row, until);
    if (!prepared.success) return prepared;
    const { at, shown, seated, rest } = prepared.value;
    spans.set(borne, [...spans.get(borne) ?? [], at]);
    unbalanced.set(borne, [...unbalanced.get(borne) ?? [], { start: from, end: to }]);

    // ---- the weight
    const settled = seated({ filmSecond: start });
    if (!settled.success) return settled;
    const { body, place } = settled.value;
    const weight = massCentre(body.rig, body.bones);
    if (!weight) return fail("The borne body has no measured mass.");
    const shares = shareWeight(Rigid.preparePoint(body.root)(weight.centre), place);
    if (!shares) return fail("Two supports stand over one point, so statics leaves their shares of the weight open.", "service");
    for (const [i, { performer }] of bearers.entries())
      loads.set(performer, [...loads.get(performer) ?? [],
        { performer: borne, mass: (weight.mass + extra) * shares.bearers[i]!, start, end }]);

    // ---- where the body rests
    let hung: boolean = false;
    for (const { performer, key: { rests, on, rise } } of bearers) {
      const own = rests === undefined ? undefined : body.rig.sites.get(rests);
      const under = on === undefined ? undefined : context.rigs.get(performer)?.sites.get(on);
      if (rests === undefined || on === undefined || rise !== undefined) {
        hung = true;
        continue;
      }
      if (!own || !under) return fail(`The region ${rests} or ${on} is not measured.`);
      const contact: Reader.IContact = { performer: borne, action: row.action, start, end, kind: "bear",
        part: bodyPart(own.bone, Q.rotateVector(own.frame.rotation, UP).z < 0), region: rests, counterpart: performer,
        support: { kind: "person", subject: performer, type: "region", region: on } };
      contacts.push(contact);
      terms.set(contact, { free: [], span: null, on: { performer, bone: under.bone } });
    }
    if (hung) pins.push(hangingPin(couple, row, body, shown));
    if (place.heels) for (const side of ["left", "right"] as const)
      contacts.push({ performer: borne, action: row.action, start, end, kind: "bear", part: `${side}Foot`, socket: "heel",
        counterpart: null, load: shares.floor / 2, support: { kind: "ground", height: place.heels.y } });

    // ---- the hands
    const hands = readCoupleHands(couple, row, (performer) => shown(performer, { filmSecond: start }));
    if (typeof hands === "string") return fail(hands);
    for (const hand of hands) {
      const track = prepareCoupleHand(hand, couple, shown);
      if (!track.success) return track;
      arms.push(track.value.arm);
      if (track.value.pin) pins.push(track.value.pin);
      contacts.push(track.value.contact);
    }

    // ---- what it comes down on
    const bearer: IPosedBody | null = shown(bearers[0]!.performer, { filmSecond: to, side: "left" });
    if (!bearer) return fail("A bearer has no pose.");
    const ground = { kind: "ground" as const, height: bearer.root.position.y };
    if (rest) for (const { part, kind } of rest.bearings)
      contacts.push({ performer: borne, action: row.action, start: to, end: until, kind, part, counterpart: null, support: ground });
    else if (row.exitBase === "standing") for (const part of ["leftFoot", "rightFoot"] as const)
      contacts.push({ performer: borne, action: row.action, start: to, end: until, kind: "plant", part, counterpart: null, support: ground });
  }
  // A performer is borne by one coupling after the other, so the first that answers is the only one.
  const roots = new Map([...spans].map(([id, list]): [string, RideRoot] => [id, (instant) => {
    for (const span of list) {
      const state = span(instant);
      if (!state.success || state.value) return state;
    }
    return { success: true, value: null };
  }]));
  const consumed = new Set<IHumanAction.Part>(actions.flatMap(({ parts }) => parts.filter(({ type }) => type === "bearPerson")));
  return { success: true, value: { roots, arms, pins, contacts, terms, loads, consumed, unbalanced } };
}

/** The pelvis of a body that only hands hold up, near where they carry it. */
function hangingPin(
  { borne, start, end }: ICouple, row: Reader.IAction, { bones }: IPosedBody,
  shown: (performer: string, instant: Reader.IInstant) => IPosedBody | null,
): IBodyPin {
  const local = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const hips = Rigid.bone(bones[Index.hips]!);
  return {
    performer: borne, action: row.action, bone: "hips", local, start, end,
    at(instant) {
      const body: IPosedBody | null = shown(borne, instant);
      return body ? { ...Rigid.prepareCompose(body.root)(hips), reach: "along", terms: null } : null;
    },
  };
}
