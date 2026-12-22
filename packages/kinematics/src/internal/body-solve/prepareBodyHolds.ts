import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { bearsLoad } from "../human-action/bearsLoad";
import type { IRig } from "../performance/retainedRigs";
import { BODY_LIMBS } from "./BODY_LIMBS";
import type { IBodyHold } from "./IBodyHold";
import type { IBodyPin } from "./IBodyPin";
import type { IBodySupports } from "./IBodySupports";
import type { IBodyTerms } from "./IBodyTerms";

/** The bone that carries each part, whether the contact fixes its attitude, and the limb it ends. */
const PARTS: Readonly<Record<Reader.IContact["part"],
  readonly [bone: Bone, fixed: boolean, limb: AutoMovieHumanLimb | null]>> = {
  leftFoot: ["leftFoot", true, "leftLeg"],
  rightFoot: ["rightFoot", true, "rightLeg"],
  leftHand: ["leftHand", true, "leftArm"],
  rightHand: ["rightHand", true, "rightArm"],
  leftLowerLeg: ["leftLowerLeg", true, null],
  rightLowerLeg: ["rightLowerLeg", true, null],
  leftUpperLeg: ["leftUpperLeg", false, null],
  rightUpperLeg: ["rightUpperLeg", false, null],
  leftLowerArm: ["leftLowerArm", false, null],
  rightLowerArm: ["rightLowerArm", false, null],
  leftUpperArm: ["leftUpperArm", false, null],
  rightUpperArm: ["rightUpperArm", false, null],
  seat: ["hips", false, null],
  back: ["chest", false, null],
  chest: ["chest", false, null],
  head: ["head", false, null],
};
const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
/** A hold that gives in nothing and takes the whole limb. */
const FIRM: IBodyTerms = { free: [], span: null, on: null };

/**
 * Prepare the reading of what a body holds on to at an instant.
 *
 * A declared goal is held where it asks. A place on the way to it is only passed
 * near. A pin is held where its law puts it. A contact that bears the body and
 * has no goal of its own is held where the reference puts it.
 */
export function prepareBodyHolds(rig: IRig, contacts: readonly Reader.IContact[], supports: IBodySupports, terminal: number) {
  const bearing: readonly Reader.IContact[] = contacts.filter((contact) => contact.start < contact.end && bearsLoad(contact));
  const names: ReadonlySet<string> = new Set(rig.skeleton!.bones.map(({ bone }) => bone));
  /** Whether a span holds at an instant, on the side that is asked for. */
  function holds({ start, end }: { readonly start: number; readonly end: number }, { filmSecond, side }: Reader.IInstant): boolean {
    const left: boolean = side === "left" || (side === undefined && filmSecond === terminal);
    return left ? start < filmSecond && filmSecond <= end : start <= filmSecond && filmSecond < end;
  }
  /** The bone of a contact and the point of it that touches. */
  function place(contact: Reader.IContact): { bone: Bone; local: Vector } | null {
    const site = rig.sites.get(contact.region ?? contact.part);
    if (site) return { bone: site.bone, local: site.frame.position };
    const [bone] = PARTS[contact.part];
    return names.has(bone) ? { bone, local: ORIGIN } : null;
  }
  /** The terms that a law gave with a contact, null without any. */
  function given(contact: Reader.IContact): IBodyTerms | null {
    return supports.terms.find(({ contact: { action, part, start } }) =>
      action === contact.action && part === contact.part && start === contact.start)?.terms ?? null;
  }
  function read(
    subject: Reader.ISubject,
    instant: Reader.IInstant,
    loose: (limb: AutoMovieHumanLimb) => boolean,
    terms: (limb: AutoMovieHumanLimb) => IBodyTerms | null,
  ): { holds: IBodyHold[]; loose: ReadonlySet<AutoMovieHumanLimb>; touches: Reader.IContact[] } {
    const world = Rigid.prepareCompose(subject.root);
    const frame = (bone: Bone): Frame => world(Rigid.bone(subject.bones![Index[bone]]!));
    const touches: Reader.IContact[] = bearing.filter((contact) => holds(contact, instant));
    const list: IBodyHold[] = [];
    const taken = new Set<AutoMovieHumanLimb>();
    const free = new Set<AutoMovieHumanLimb>();
    for (const goal of subject.limbs) {
      const { limb, requested, reach, orientationErrorDegrees } = goal;
      taken.add(limb);
      if (loose(limb)) {
        free.add(limb);
        continue;
      }
      const exact: boolean = reach === "exact";
      const wanted: Frame = reach === "toward" ? goal.actual : requested;
      const attitude: Frame["rotation"] | null = orientationErrorDegrees === null ? null : wanted.rotation;
      const touch: Reader.IContact | undefined = touches.find(({ part }) => PARTS[part][2] === limb);
      list.push({ bone: BODY_LIMBS[limb][2], local: ORIGIN, facing: Q.identity(), target: wanted.position, attitude, exact, limb, goal,
        terms: reach === "toward" ? FIRM : terms(limb) ?? (touch && given(touch)) ?? FIRM });
    }
    for (const pin of supports.pins) {
      const wanted: IBodyPin.IPlace | null = holds(pin, instant) && names.has(pin.bone) ? pin.at(instant) : null;
      if (wanted) list.push({ bone: pin.bone, local: pin.local.position, facing: pin.local.rotation, target: wanted.position,
        attitude: wanted.rotation, exact: wanted.reach === "exact", limb: null, goal: null, terms: wanted.terms ?? FIRM });
    }
    const held = new Set<string>();
    for (const contact of touches) {
      const [bone, fixed, limb] = PARTS[contact.part];
      if (limb && taken.has(limb)) continue;
      const own: IBodyTerms = given(contact) ?? FIRM;
      if (fixed) {
        if (!names.has(bone) || held.has(bone)) continue;
        held.add(bone);
        if (limb) taken.add(limb);
        const { position, rotation } = frame(bone);
        list.push({ bone, local: ORIGIN, facing: Q.identity(), target: position, attitude: rotation, exact: true, limb, goal: null, terms: own });
        continue;
      }
      const touch = place(contact);
      if (!touch) continue;
      const key: string = `${touch.bone}/${contact.region ?? contact.part}`;
      if (held.has(key)) continue;
      held.add(key);
      list.push({ ...touch, facing: Q.identity(), target: Rigid.preparePoint(frame(touch.bone))(touch.local),
        attitude: null, exact: true, limb: null, goal: null, terms: own });
    }
    return { holds: list, loose: free, touches };
  }
  return { read, place, holds };
}
