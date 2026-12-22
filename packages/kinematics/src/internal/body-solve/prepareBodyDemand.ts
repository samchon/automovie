import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { bearsLoad } from "../human-action/bearsLoad";
import { bearingPoints } from "../human-support/bearingPoints";
import { addTurns } from "./addTurns";
import { BODY_LIMBS } from "./BODY_LIMBS";
import { captureEdges } from "./captureEdges";
import type { FootSole } from "./FootSole";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyHold } from "./IBodyHold";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyTerms } from "./IBodyTerms";
import type { prepareBody } from "./prepareBody";
import { prepareBodyHolds } from "./prepareBodyHolds";
import { supportEdges } from "./supportEdges";

const FEET = ["leftFoot", "rightFoot"] as const;

/**
 * Prepare the reading of what an instant of the reference asks of the body.
 *
 * What the feet, the hands and the mass centre keep is read from the stated pose.
 * The layers then add to the pose alone, so a breath moves the chest and no foot.
 */
export function prepareBodyDemand(props: {
  readonly member: IBodyMember;
  readonly body: ReturnType<typeof prepareBody>;
  readonly soles: Readonly<Record<"leftFoot" | "rightFoot", FootSole>>;
  readonly terminal: number;
}) {
  const { member, member: { rig, contacts, supports, added }, body, soles, terminal } = props;
  const holds = prepareBodyHolds(rig, contacts, supports, terminal);
  /** Every time within the motion at which a bearing comes or goes. */
  const changes: readonly number[] = [...new Set(contacts.flatMap((contact) => contact.start < contact.end && bearsLoad(contact) ?
    [contact.start, contact.end] : []))].filter((time) => time < terminal).sort((a, b) => a - b);
  const later = new Map<number, readonly Vector[] | null>();
  const unjudged = (instant: Reader.IInstant): boolean => supports.unbalanced.some((span) => holds.holds(span, instant));
  const gripped = (touches: readonly Reader.IContact[]): boolean => touches.some(({ kind }) => kind === "grip");

  /** What bears the body from a change of its bearings on, null where that does not tell how far it may lean. */
  function bear(time: number): readonly Vector[] | null {
    const known = later.get(time);
    if (known !== undefined) return known;
    const instant: Reader.IInstant = { filmSecond: time, side: "right" };
    const subject: Reader.ISubject | null = unjudged(instant) ? null : member.read(instant);
    let points: readonly Vector[] | null = null;
    if (subject?.bones) {
      const { holds: held, touches } = holds.read(subject, instant,
        (limb) => member.loose(limb, instant), (limb) => member.terms(limb, instant));
      if (!gripped(touches)) points = support(subject, held, touches).points;
    }
    later.set(time, points);
    return points;
  }
  /** The points at which some contacts bear the body, and the lowest ground among them. */
  function support(subject: Reader.ISubject, held: readonly IBodyHold[], touches: readonly Reader.IContact[]):
    { readonly points: readonly Vector[]; readonly ground: Frame | null } {
    const world = Rigid.prepareCompose(subject.root);
    const at = (bone: Bone, local: Vector): Vector =>
      Rigid.preparePoint(world(Rigid.bone(subject.bones![Index[bone]]!)))(local);
    const points: Vector[] = [];
    let ground: Frame | null = null;
    for (const contact of touches) {
      const { support, part, region, socket } = contact;
      const surface: Frame | null = support.kind !== "ground" ? null : support.frame ??
        { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      // On a stair nothing is below the lower tread.
      if (surface && (!ground || surface.position.y < ground.position.y)) ground = surface;
      const touch = holds.place(contact);
      const own: Vector | null = touch && at(touch.bone, touch.local);
      if (part !== "leftFoot" && part !== "rightFoot") {
        points.push(...bearingPoints({ contact, frame: surface, point: own, sole: null }));
        continue;
      }
      // The foot is judged at the place that it is held at, not where the reference has it.
      const hold: IBodyHold | undefined = held.find(({ bone, exact, limb, target, attitude }) =>
        bone === part && limb && exact && target && attitude);
      const from = Rigid.prepareLocalPoint(world(Rigid.bone(subject.bones![Index[part]]!)));
      const to = hold && Rigid.preparePoint({ position: hold.target!, rotation: hold.attitude! });
      const settle = (point: Vector): Vector => to ? to(from(point)) : point;
      const sole: Vector[] = soles[part].map(({ bone, local }) => settle(at(bone, local)));
      // The point that the contact names, else the lowest one of the sole.
      let point: Vector | null = sole.reduce<Vector | null>((least, other) => least && least.y <= other.y ? least : other, null);
      if (region) point = own && settle(own);
      else if (typeof socket === "string" || socket?.type === "named") {
        const site = rig.sites.get(`${typeof socket === "string" ? socket : socket.name}${part === "leftFoot" ? "Left" : "Right"}`);
        if (site) point = settle(at(site.bone, site.frame.position));
      } else if (socket) point = settle(at(part, socket.type === "point" ? socket.point : socket));
      points.push(...bearingPoints({ contact, frame: surface, sole, point }));
    }
    return { points, ground };
  }
  return function read(
    subject: Reader.ISubject,
    instant: Reader.IInstant,
    loose: (limb: AutoMovieHumanLimb) => boolean,
    terms: (limb: AutoMovieHumanLimb) => IBodyTerms | null,
  ): IBodyDemand {
    const { holds: held, loose: free, touches } = holds.read(subject, instant, loose, terms);
    const { points, ground } = support(subject, held, touches);
    const world = Rigid.prepareCompose(subject.root);
    const leaning: boolean = unjudged(instant);
    const pose = subject.motion?.pose;
    const judged = new Set<Bone>();
    for (const { limb, goal } of held) if (limb && goal) for (const bone of BODY_LIMBS[limb]) judged.add(bone);
    for (const limb of free) for (const bone of BODY_LIMBS[limb]) judged.add(bone);
    const stated = {
      root: pose?.root ? world({ position: pose.root.translation, rotation: pose.root.rotation }) : subject.root,
      joints: body.admit(pose?.joints ?? []),
    };
    const sum = added?.at(instant.filmSecond);
    return {
      ...(sum ? {
        root: { ...stated.root, position: V.add(stated.root.position, Q.rotateVector(subject.root.rotation, sum.pelvis)) },
        joints: body.admit(addTurns(stated.joints, sum.joints)),
      } : stated),
      stated, holds: held, loose: free, judged,
      unloaded: new Set<Bone>(FEET.filter((foot) => !touches.some(({ part }) => part === foot))),
      ground,
      loads: supports.loads.flatMap((load) => "acts" in load || !holds.holds(load, instant) ? [] : [load]),
      forces: supports.loads.flatMap((load) => !("acts" in load) || !holds.holds(load, instant) ? [] : [{
        ...load.at(instant.filmSecond), share: load.share(instant.filmSecond),
        acting: holds.holds({ start: load.acts, end: load.end }, instant) }]),
      support: points.length && !gripped(touches) && !leaning ? {
        edges: supportEdges(points),
        floor: Math.min(...points.map(({ y }) => y)), height: Math.max(...points.map(({ y }) => y)),
        standing: touches.length === 2 && FEET.every((foot) => touches.some(({ part }) => part === foot)),
        reach: (height) => captureEdges({ points, height, time: instant.filmSecond, bear,
          changes: changes.filter((time) => time > instant.filmSecond || time === instant.filmSecond && instant.side === "left") }),
      } : null,
      airborne: !touches.length && !leaning,
    };
  };
}
