import {
  AutoMovieGeometryBoneIndex as Index,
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
 * near. A contact that bears the body and has no goal of its own is held where
 * the reference puts it.
 */
export function prepareBodyHolds(rig: IRig, contacts: readonly Reader.IContact[], terminal: number) {
  const bearing: readonly Reader.IContact[] = contacts.filter((contact) => contact.start < contact.end && bearsLoad(contact));
  const names: ReadonlySet<string> = new Set(rig.skeleton!.bones.map(({ bone }) => bone));
  /** The contacts that bear the body at an instant. */
  function touching({ filmSecond, side }: Reader.IInstant): Reader.IContact[] {
    const left: boolean = side === "left" || (side === undefined && filmSecond === terminal);
    return bearing.filter(({ start, end }) =>
      left ? start < filmSecond && filmSecond <= end : start <= filmSecond && filmSecond < end);
  }
  /** The bone of a contact and the point of it that touches. */
  function place(contact: Reader.IContact): { bone: Bone; local: Vector } | null {
    const site = rig.sites.get(contact.region ?? contact.part);
    if (site) return { bone: site.bone, local: site.frame.position };
    const [bone] = PARTS[contact.part];
    return names.has(bone) ? { bone, local: ORIGIN } : null;
  }
  function read(
    subject: Reader.ISubject,
    instant: Reader.IInstant,
    loose: (limb: AutoMovieHumanLimb) => boolean,
    terms: (limb: AutoMovieHumanLimb) => IBodyTerms | null,
  ): { holds: IBodyHold[]; loose: ReadonlySet<AutoMovieHumanLimb>; touches: Reader.IContact[] } {
    const world = Rigid.prepareCompose(subject.root);
    const frame = (bone: Bone): Frame => world(Rigid.bone(subject.bones![Index[bone]]!));
    const holds: IBodyHold[] = [];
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
      const given: IBodyTerms = reach === "toward" ? FIRM : terms(limb) ?? FIRM;
      holds.push({ bone: BODY_LIMBS[limb][2], local: ORIGIN, target: wanted.position, attitude, exact, limb, goal,
        // What keeps no attitude has none to give.
        terms: attitude ? given : { ...given, free: [] } });
    }
    const touches = touching(instant);
    const held = new Set<string>();
    for (const contact of touches) {
      const [bone, fixed, limb] = PARTS[contact.part];
      if (limb && taken.has(limb)) continue;
      if (fixed) {
        if (!names.has(bone) || held.has(bone)) continue;
        held.add(bone);
        if (limb) taken.add(limb);
        const { position, rotation } = frame(bone);
        holds.push({ bone, local: ORIGIN, target: position, attitude: rotation, exact: true, limb, goal: null, terms: FIRM });
        continue;
      }
      const touch = place(contact);
      if (!touch) continue;
      const key: string = `${touch.bone}/${contact.region ?? contact.part}`;
      if (held.has(key)) continue;
      held.add(key);
      holds.push({ ...touch, target: Rigid.preparePoint(frame(touch.bone))(touch.local),
        attitude: null, exact: true, limb: null, goal: null, terms: FIRM });
    }
    return { holds, loose: free, touches };
  }
  return { read, place };
}
