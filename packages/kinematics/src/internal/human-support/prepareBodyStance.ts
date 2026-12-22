import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import { soleHeading } from "../human-gait/soleHeading";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IBearing } from "./IBearing";
import type { ILimbHold } from "./ILimbHold";
import type { IPosture } from "./IPosture";
import type { IPostureKey } from "./IPostureKey";
import type { IStanceLive } from "./IStanceLive";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { IStancePlaces } from "./IStancePlaces";
import type { IStanceScript } from "./IStanceScript";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { completePostures } from "./completePostures";
import { footPoint } from "./footPoint";
import { freeSpans } from "./freeSpans";
import { holdSelf } from "./holdSelf";
import { holdTerms } from "./holdTerms";
import { levelEntry } from "./levelEntry";
import { lyingPatch } from "./lyingPatch";
import { measureStance } from "./measureStance";
import { placeBearings } from "./placeBearings";
import { prepareCarriedTurn } from "./prepareCarriedTurn";
import { prepareFlatPalms } from "./prepareFlatPalms";
import { prepareLimbWays } from "./prepareLimbWays";
import { preparePostures } from "./preparePostures";
import { prepareStanceRoot } from "./prepareStanceRoot";
import { prepareStanceSwings } from "./prepareStanceSwings";
import { publishBearing } from "./publishBearing";
import { selfPlace } from "./selfPlace";
import { supportVelocity } from "./supportVelocity";
import { swingOver } from "./swingOver";

type Posed = Pick<IStanceLive, "second" | "left" | "posture" | "bones">;

const LIMBS: readonly AutoMovieHumanLimb[] = ["leftArm", "rightArm", "leftLeg", "rightLeg"];
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * State where a supported body and its limbs are wanted, on what it bears and
 * what is left open.
 *
 * Every support, rise, seat and hold declares a script of bearings and postures,
 * and this one law reads it. It fits no limb and judges no reach, range or
 * balance: the solve of the whole body finds the joints. It refuses only a
 * missing measurement and a declaration that contradicts itself.
 */
export function prepareBodyStance(
  input: ISupportInput, script: IStanceScript,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { rig, row, end, joints, entry: contactsBefore } = input;
  const { performer, action, interval: { start } } = row;
  const { windows, keys: authored, self = [], minimumJerk, free = false, driven } = script;
  const { bearings, flights, boundaries } = windows;
  if (start >= end) return motionFailure("motion.support", "timing", action, "a positive interval",
    "A supported body needs time.", ["props", "contacts"]);

  // The postures come first and need no place.
  const level: ReturnType<typeof levelEntry> = levelEntry(input);
  const opened: boolean = authored[0]?.second === start;
  const entered: IPostureKey = { second: start, stop: true, yaw: 0, pitch: level.pitch, roll: level.roll, joints: {} };
  const keys: readonly IPostureKey[] = completePostures(input, windows, entered, authored);
  const curves: ReturnType<typeof preparePostures> = preparePostures({ frame: level.frame, joints, keys,
    ...(minimumJerk && { rest: Sampling.prepareMinimumJerk() }) });
  const carrier: ReturnType<typeof prepareCarriedTurn> = prepareCarriedTurn(bearings);
  const standing: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(joints.map((joint) => [joint.bone, joint]));
  function pose(second: number, left: boolean): Posed {
    const own: IPosture = curves.read(second, left);
    const moved = carrier?.(second, left);
    const posture: IPosture = moved ? { ...own, rotation: Q.multiply(moved.turn, own.rotation),
      spin: V.add(moved.spin, Q.rotateVector(moved.turn, own.spin)) } : own;
    if (!own.joints.length) return { second, left, posture, bones: input.bones };
    const all: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(standing);
    for (const joint of own.joints) all.set(joint.bone, joint);
    const bones: IAutoMovieResolvedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...all.values()] });
    return { second, left, posture, bones };
  }

  const measure: IStanceMeasure | undefined = measureStance(input);
  const placed: ReturnType<typeof placeBearings> = placeBearings({ input, measure, windows, keys, opened, stated: curves.bones, pose });
  if (!placed.success) return placed;
  const places: IStancePlaces = placed.value;

  function isLoose(key: IPostureKey): boolean {
    return key.free ?? free;
  }
  function loose(second: number): boolean {
    const k: number = keys.findIndex((key: IPostureKey): boolean => key.second >= second);
    return isLoose(keys[k]!) || (keys[k]!.second !== second && isLoose(keys[k - 1]!));
  }
  const led: ReturnType<typeof prepareStanceRoot> = prepareStanceRoot({ input, windows, places, keys, opened, loose, pose });
  if (!led.success) return led;
  const way = led.value;
  function live(second: number, left: boolean): IStanceLive {
    const posed: Posed = pose(second, left);
    const { position, velocity } = way.read(posed);
    return { ...posed, root: { position, rotation: posed.posture.rotation }, velocity };
  }

  /** Whether the way of a limb from one bearing to the next is left to the postures. */
  function posed(limb: AutoMovieHumanLimb, from: number, to: number): boolean {
    return flights.some((flight): boolean => flight.start < to && from < flight.end) || authored.some((key: IPostureKey): boolean =>
      from < key.second && key.second < to && BODY_LIMBS[limb].some((bone): boolean => key.joints[bone] !== undefined));
  }
  const following: Map<IBearing, IBearing> = new Map();
  for (const [k, item] of bearings.entries()) {
    const { limb, part } = item;
    if (!limb) continue;
    const next: IBearing | undefined = bearings.slice(k + 1).find((other: IBearing): boolean => other.part === part);
    if (next && item.end < next.start && !driven?.has(limb) && !posed(limb, item.end, next.start)) following.set(item, next);
  }
  const swung: ReadonlySet<IBearing> = new Set(following.values());
  for (const item of bearings) if (item.apex !== undefined && (!swung.has(item) || (item.lift === undefined && !places.levels.has(item))))
    return motionFailure("motion.support", "parameter", item.part, "a swing with a height between two contacts",
      "The posture or another movement leads this part to its contact, so it has no highest lift of its own.", ["props", "contacts"]);
  const steps: ReadonlyMap<IBearing, IBearing> = new Map([...following].filter(([item]): boolean => places.levels.has(item)));
  let swings: { knots: readonly number[]; read: (side: AutoMovieHumanSide, now: IStanceLive) => IAutoMovieRigidTransform } | undefined;
  if (steps.size) {
    const heading: number = soleHeading(input.root);
    const prepared: ReturnType<typeof prepareStanceSwings> = prepareStanceSwings({ input, measure: measure!, places, bearings, swings: steps,
      guide: (second: number): IGaitMotion => {
        const { root, velocity, posture } = live(second, false);
        return { position: root.position, velocity: velocity ?? ORIGIN, heading: heading + posture.heading, turning: posture.turning };
      } });
    if (!prepared.success) return prepared;
    swings = prepared.value;
  }

  const owners: Map<ILimbHold, IBearing> = new Map();
  const ways: { limb: AutoMovieHumanLimb; way: ReturnType<typeof prepareLimbWays> }[] = [];
  for (const limb of LIMBS) {
    const holds: ILimbHold[] = [];
    for (const item of bearings) {
      if (item.limb !== limb) continue;
      const hold: ILimbHold = holdBearing(item);
      owners.set(hold, item);
      holds.push(hold);
    }
    for (const own of self) if (own.limb === limb) holds.push(holdSelf(own));
    holds.sort((a: ILimbHold, b: ILimbHold): number => a.start - b.start);
    if (holds.some((hold: ILimbHold, k: number): boolean => k > 0 && holds[k - 1]!.end > hold.start))
      return motionFailure("motion.support", "timing", limb, "one hold of a limb at a time",
        "Two contacts hold the same limb at once.", ["props", "selfContacts"]);
    if (holds.length) ways.push({ limb, way: prepareLimbWays({ limb, holds, start, end, driven: driven?.has(limb) === true,
      knots: keys.map(({ second }: IPostureKey): number => second), carry, flown }) });
  }
  function flown(second: number, left: boolean): IStanceLive | undefined {
    return flights.some((flight): boolean => (left ? flight.end : flight.start) === second) ? live(second, left) : undefined;
  }

  function holdBearing(item: IBearing): ILimbHold {
    const { start: from, end: to, round } = item;
    const hand = places.hands.get(item);
    if (hand) return { start: from, end: to, turned: round !== true, contact: hand.contact, at: (): IAutoMovieRigidTransform => hand.goal };
    return { start: from, end: to, turned: true, contact: touches(item),
      at: (now: IStanceLive): IAutoMovieRigidTransform => places.feet!.ankle(item, now) };
  }
  /** The point of a foot that touches, in the foot's bone. */
  function touches(item: IBearing): IAutoMovieVector3 {
    const foot: IStanceMeasure["feet"]["left"] = measure!.feet[item.part === "leftFoot" ? "left" : "right"];
    const name: ReturnType<typeof footPoint> = footPoint(item);
    return Rigid.prepareLocalPoint(foot.ankle)(name === "sole" ? ORIGIN : foot[name]);
  }
  function carry(before: ILimbHold, after: ILimbHold): ((now: IStanceLive) => IAutoMovieRigidTransform) | undefined {
    const from: IBearing | undefined = owners.get(before), to: IBearing | undefined = owners.get(after);
    if (!from || !to || following.get(from) !== to) return undefined;
    if (places.levels.has(from)) return (now: IStanceLive): IAutoMovieRigidTransform => swings!.read(from.part === "leftFoot" ? "left" : "right", now);
    const { lift, apex } = to;
    const peak: number | undefined = apex === undefined ? undefined : (apex - before.end) / (after.start - before.end);
    return lift === undefined ? undefined : (now: IStanceLive): IAutoMovieRigidTransform =>
      swingOver(places.hands.get(from)!.goal, places.hands.get(to)!.goal, lift, (now.second - before.end) / (after.start - before.end), peak);
  }

  // What bears is published with what its declaration leaves open.
  const contacts: Reader.IContact[] = [];
  const terms: Map<Reader.IContact, IBodyTerms> = new Map();
  const footfalls: Reader.IFootfall[] = [];
  const patch: Reader.IContact["material"] = lieStill();
  const carried: ReturnType<typeof supportVelocity> = supportVelocity(rig);
  for (const item of bearings) {
    const landing: IStanceLive = live(item.start, false);
    const { contact, terms: open, point } = publishBearing({ input, measure, places, item, landing, patch });
    contacts.push(contact);
    if (open) terms.set(contact, open);
    const { part, start: lands } = item;
    if ((part !== "leftFoot" && part !== "rightFoot") || lands <= start || lands > row.interval.end ||
        bearings.some((other: IBearing): boolean => other !== item && other.part === part && other.end === lands)) continue;
    // A swing sets the foot down at rest. Out of the air the body and the moving leg bring it.
    const falling: IStanceLive | undefined = flown(lands, true);
    footfalls.push({ performer, foot: part, filmSecond: lands, point,
      id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "support", part, lands]),
      velocity: falling ? carried(part, Rigid.preparePoint(Rigid.prepareCompose(falling.root)(Rigid.bone(falling.bones[Index[part]]!)))(touches(item)),
        falling, curves.rates(lands, true)) : ORIGIN });
  }
  for (const own of self) {
    if (!own.contact) continue;
    contacts.push(own.contact);
    const now: IStanceLive = live(own.start, false);
    const open: IBodyTerms | undefined = holdTerms({ id: JSON.stringify([performer, action, own.contact.part, own.start]),
      bone: holdSelf(own).at(now), face: selfPlace(own, now), on: { performer, bone: own.on } });
    if (open) terms.set(own.contact, open);
  }

  /** The measured surface of a body that lies on its back and does not turn or rise. */
  function lieStill(): Reader.IContact["material"] {
    const [only]: readonly IBearing[] = bearings;
    if (row.entryBase !== "lying" || bearings.length !== 1 || only!.part !== "back" || only!.start !== start || only!.frame ||
        keys.some(({ yaw, pitch, roll, lift }: IPostureKey): boolean => yaw !== 0 || pitch !== 0 || roll !== 0 || (lift ?? 0) !== 0))
      return undefined;
    const ground: Reader.IContact["support"] | undefined = contactsBefore.find(({ part, kind }): boolean => part === "back" && kind === "lie")?.support;
    return ground?.kind === "ground" && !ground.frame && !ground.point ? lyingPatch(input, curves.bones, ground.height ?? 0) : undefined;
  }

  const flat: Record<AutoMovieHumanSide, IAutoMovieMotionInterval[]> = { left: [], right: [] };
  for (const item of bearings) if (places.hands.has(item) && !item.grip) flat[item.limb === "leftArm" ? "left" : "right"].push(item);
  for (const own of self) if (own.flat) flat[own.limb === "leftArm" ? "left" : "right"].push(own);
  const palms: ReturnType<typeof prepareFlatPalms> = prepareFlatPalms(input, flat, curves.bones);

  function at(second: number, left: boolean): ITravelPose {
    const now: IStanceLive = live(second, left);
    const limbs: ITravelPose["limbs"] = {};
    for (const { limb, way: goal } of ways) {
      const wanted = goal.read(now);
      if (wanted) limbs[limb] = wanted;
    }
    return { root: now.root, velocity: now.velocity, angularVelocity: now.posture.spin,
      joints: [...now.posture.joints, ...palms.read(second)], limbs };
  }
  const knots: Set<number> = new Set([...boundaries, ...way.knots, ...palms.knots, ...(swings?.knots ?? []),
    ...ways.flatMap(({ way: goal }): readonly number[] => goal.knots)]);
  return { success: true, value: { contacts, terms, footfalls, airborne: flights, unbalanced: tips(), at,
    knots: [...knots].filter((second: number): boolean => start <= second && second <= end).sort((a: number, b: number): number => a - b) } };

  /** The times in which the body may tip, or something that moves carries it. */
  function tips(): IAutoMovieMotionInterval[] {
    return freeSpans(keys.map((key: IPostureKey) => ({ second: key.second, free: isLoose(key) })),
      bearings.filter(({ carried }: IBearing): boolean => carried !== undefined));
  }
}
