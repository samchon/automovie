import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * A support planner's contact (`support`) as the whole-body fit takes it and as
 * the trajectory between keys pivots about it: the bone and point that bear, the
 * place held, the normal laid flat and the bones that bear on the floor.
 */

/*
 * A contact as the fit takes it: its target and the part that bears on the
 * floor.
 */
export interface ISupportContactForm {
  /*
   * The fit's target.
   */
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget;

  /*
   * The bones that bear on the floor, for a contact on it.
   */
  bearing?: RegExp;
}

/*
 * A contact as a plan places it: with the index of the stance it was last set
 * down in, its identity among the plan's contacts and its limb.
 */
export interface ISupportContactPlaced
  extends IAutoMovieMotionHumanSupport.IContact {
  /*
   * The stance it was set down in.
   */
  placed: number;

  /*
   * Its index among the plan's distinct contacts: two contacts are one where
   * they touch the same target in the same way with the same part and inset
   * since the same stance.
   */
  identity: number;

  /*
   * The index of the limb it belongs to, which steps as one: a foot and its
   * knee are one leg, a hand its arm; a part of the trunk is its own, since the
   * trunk rolls from one to another and never steps.
   */
  limb: number;
}

/*
 * A stance with its contacts placed.
 */
export interface ISupportContactStance
  extends IAutoMovieMotionHumanSupport.IStance {
  /*
   * The placed contacts.
   */
  contacts: readonly ISupportContactPlaced[];
}

/*
 * A contact's place: a world point in metres, or null for an unnamed floor
 * place.
 */
export type SupportContactPlace = (
  contact: ISupportContactPlaced,
) => IAutoMovieVector3 | null;

/*
 * A contact's form, then its form at a place.
 */
export type SupportContactForm = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => (aimed: IAutoMovieVector3 | null) => ISupportContactForm;

/*
 * One current contact observation, including an unnamed floor target.
 */
export interface ISupportContactPoint {
  /*
   * The contact whose actual form supplies its local offset.
   */
  contact: IAutoMovieMotionHumanSupport.IContact;

  /*
   * The world-metre target, or null for an unnamed floor place.
   */
  at: IAutoMovieVector3 | null;
}

/*
 * The target of a part stepping from one contact to another, at the top of
 * its swing: over the middle of the step, lifted by a stepping limb's rise
 * (`crawl.LIFT`) above the higher end, its surface facing as it will bear.
 * Where only one end has a place the swing rises over it; where neither has,
 * the part swings free.
 * Parameter form: The plan's contact forms (`prepareForm`) for its body.
 * Parameter to: The contact it steps to.
 * Parameter rise: How high the swing clears the higher end, metres.
 * Returns: The fit's target, or null for a step with no place, by where it
 * leaves and where it sets down, world metres, no place when null, and a
 * caller-owned world waypoint that clears the obstacle, when given.
 */
export function prepareSupportContactSwing(
  form: SupportContactForm,
  to: IAutoMovieMotionHumanSupport.IContact,
  rise: number,
): (
  from: IAutoMovieVector3 | null,
  onto: IAutoMovieVector3 | null,
  via?: IAutoMovieVector3,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget | null {
  const bear: ReturnType<SupportContactForm> = form({ ...to, kind: "bear" });
  return (from, onto, via) => {
    if (via !== undefined) return bear(via).target;
    const a: IAutoMovieVector3 | null = from ?? onto;
    const b: IAutoMovieVector3 | null = onto ?? from;
    if (a === null || b === null) return null;
    const top: IAutoMovieVector3 = {
      x: (a.x + b.x) / 2,
      y: Math.max(a.y, b.y) + rise,
      z: (a.z + b.z) / 2,
    };
    return bear(top).target;
  };
}

/*
 * The contact window's part a support part bears through: a knee through its
 * shin, the lower leg's window; the trunk's window named by the back for
 * every lying position, the front's too, as the lying law names it
 * (`lieDown`); any other part its own.
 * Parameter part: The support part.
 * Returns: The contact window's part name.
 */
export function supportContactWindow(
  part: IAutoMovieMotionHumanSupport.Part,
): string {
  return part.endsWith("Knee")
    ? part.replace("Knee", "LowerLeg")
    : part === "front"
      ? "back"
      : part;
}

/*
 * The index of the limb a part belongs to (`ISupportContactPlaced.limb`).
 */
export function limbOf(part: IAutoMovieMotionHumanSupport.Part): number {
  switch (part) {
    case "leftFoot":
    case "leftKnee":
      return 0;
    case "rightFoot":
    case "rightKnee":
      return 1;
    case "leftHand":
      return 2;
    case "rightHand":
      return 3;
    case "seat":
      return 4;
    case "back":
      return 5;
    case "front":
      return 6;
  }
}

/*
 * Contacts by their identity, the first of each; undefined where none of them
 * has it.
 * Parameter contacts: The contacts.
 * Returns: The contacts by identity.
 */
export function supportContactsByIdentity(
  contacts: readonly ISupportContactPlaced[],
): readonly (ISupportContactPlaced | undefined)[] {
  const out: (ISupportContactPlaced | undefined)[] = [];
  for (const contact of contacts)
    if (out[contact.identity] === undefined) out[contact.identity] = contact;
  return out;
}

/*
 * The stances with each contact marked by the stance it was set down in: a
 * part bearing in the stance before on the same target and in the same way
 * bears on from it, and one that bore in none, or that the stance sets down
 * anew (`step`), is set down in that stance. An authored contact is matched to
 * its record here alone; every later reading takes the record's identity.
 * Parameter stances: The authored stances.
 * Returns: The stances with placed contacts.
 */
export function supportContactPlacements(
  stances: readonly IAutoMovieMotionHumanSupport.IStance[],
): ISupportContactStance[] {
  const out: ISupportContactStance[] = [];
  let identities: number = 0;
  for (let i: number = 0; i < stances.length; ++i) {
    const before: readonly ISupportContactPlaced[] = out[i - 1]?.contacts ?? [];
    const contacts: ISupportContactPlaced[] = [];
    for (const c of stances[i]!.contacts) {
      const alike = (p: ISupportContactPlaced): boolean =>
        p.part === c.part &&
        p.kind === c.kind &&
        p.socket === c.socket &&
        (p.inset ?? 0) === (c.inset ?? 0) &&
        sameTarget(p.target, c.target);
      const was: ISupportContactPlaced | undefined =
        c.step === true ? undefined : before.find(alike);
      const known: ISupportContactPlaced | undefined =
        was ??
        contacts.find(
          (p: ISupportContactPlaced): boolean => p.placed === i && alike(p),
        );
      contacts.push({
        ...c,
        placed: known?.placed ?? i,
        identity: known?.identity ?? identities++,
        limb: limbOf(c.part),
      });
    }
    out.push({ ...stances[i]!, contacts });
  }
  return out;
}

function sameTarget(
  a: IAutoMovieMotionHumanSupport.IContact["target"],
  b: IAutoMovieMotionHumanSupport.IContact["target"],
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined || a === "on" || b === "on")
    return false;
  switch (a.kind) {
    case "person":
      return (
        b.kind === a.kind && a.subject === b.subject && a.region === b.region
      );
    case "self":
      return b.kind === a.kind && a.region === b.region;
    case "prop":
      return b.kind === a.kind && a.subject === b.subject && a.point === b.point;
    case "point":
      return (
        b.kind === a.kind &&
        a.frame === b.frame &&
        sameVector(a.at, b.at) &&
        sameVector(a.normal, b.normal)
      );
    case "none":
      return b.kind === a.kind && a.line === b.line && a.range === b.range;
  }
}

function sameVector(
  a: IAutoMovieVector3 | undefined,
  b: IAutoMovieVector3 | undefined,
): boolean {
  return (
    a === b ||
    (a !== undefined &&
      b !== undefined &&
      a.x === b.x &&
      a.y === b.y &&
      a.z === b.z)
  );
}

/*
 * Where a contact on the action's surface (`on`) lies: on its own side of the
 * surface's point (a hand out by the shoulder's half width, a foot or a knee
 * by the hip's, the trunk at its middle) and in from the edge along the
 * heading by its inset (`HumanSupport.IContact.inset`), a share of the
 * forearm and hand's length.
 * Parameter body: The body.
 * Parameter c: The contact.
 * Returns: The place, world metres, by the surface's point, world metres, and the
 * heading the body enters with, degrees.
 */
export function prepareSupportContactOnSurface(
  body: IAutoMovieMotionHumanBody,
  c: IAutoMovieMotionHumanSupport.IContact,
): (edge: IAutoMovieVector3, yaw: number) => IAutoMovieVector3 {
  const sign: number = c.part.startsWith("left")
    ? 1
    : c.part.startsWith("right")
      ? -1
      : 0;
  const half: number = c.part.endsWith("Hand")
    ? body.measure.shoulderHalfWidth
    : body.measure.hipHalfWidth;
  const reach: number = body.measure.forearm + body.measure.hand;
  const local: IAutoMovieVector3 = {
    x: sign * half,
    y: 0,
    z: (c.inset ?? 0) * reach,
  };
  return (edge, yaw) => prepareHumanFramePoint({ origin: edge, yaw })(local);
}

/*
 * Where support parts bear in one posture, dropped to the floor: the places
 * contacts without one keep, in the parts' order.
 */
export function prepareSupportContactOnFloors(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  const pinned: ReturnType<typeof preparePinnedMany> = preparePinnedMany(
    body,
    parts,
  );
  return (posture) =>
    pinned(posture).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.z,
      }),
    );
}

/*
 * Prepare the exact local contact datums and demanded frames for fixed
 * contacts/targets on one unchanged body. Each returned read observes its
 * actual current posture; no achieved point or pose is prepared here.
 * Parameter body: The unchanged body/surfaces/rig.
 * Parameter contacts: Fixed ordered contact/target pairs, including null floor
 * places.
 * Returns: A fresh-point reader of a posture, in the contacts' order.
 */
export function prepareSupportContactPoints(
  body: IAutoMovieMotionHumanBody,
  contacts: readonly ISupportContactPoint[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  if (contacts.length === 0) return (): IAutoMovieVector3[] => [];
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const targets: readonly ITargetPoint[] = contacts.map(
    (item: ISupportContactPoint): ITargetPoint => {
      const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = form(
        item.contact,
      )(item.at).target;
      return {
        bone: target.bone,
        index: AutoMovieEngineBoneIndex[target.bone],
        point: target.point ?? { x: 0, y: 0, z: 0 },
      };
    },
  );
  const requested: readonly AutoMovieHumanoidBone[] = targets.map(
    ({ bone }: ITargetPoint): AutoMovieHumanoidBone => bone,
  );
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3[] => {
    const bones: IAutoMovieResolvedBones = frames(resolve(posture).pose);
    return targets.map(
      ({ index, point }: ITargetPoint): IAutoMovieVector3 => {
        const bone: IAutoMovieResolvedBone = bones[index]!;
        return AutoMovieEngineVector3.add(
          bone.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
        );
      },
    );
  };
}

/*
 * A contact's datum on its bone.
 */
interface ITargetPoint {
  bone: AutoMovieHumanoidBone;
  index: number;
  point: IAutoMovieVector3;
}

/*
 * Observe one candidate's part-origin frames without a goal or offset
 * substitution.
 */
function preparePinnedMany(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  if (parts.length === 0) return (): IAutoMovieVector3[] => [];
  const requested: readonly AutoMovieHumanoidBone[] = parts.map(originOf);
  const indices: readonly number[] = requested.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );
  const bonesOf: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (posture) => {
    const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
    return indices.map(
      (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
    );
  };
}

/*
 * The bone whose origin a part is read at.
 */
function originOf(
  part: IAutoMovieMotionHumanSupport.Part,
): AutoMovieHumanoidBone {
  switch (part) {
    case "leftFoot":
      return "leftToes";
    case "rightFoot":
      return "rightToes";
    case "leftHand":
      return "leftHand";
    case "rightHand":
      return "rightHand";
    case "leftKnee":
      return "leftLowerLeg";
    case "rightKnee":
      return "rightLowerLeg";
    default:
      return "hips";
  }
}
