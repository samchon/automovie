import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { IStanceFoot } from "../human-gait/IStanceFoot";
import { placeLevel } from "../human-gait/placeLevel";
import { soleHeading } from "../human-gait/soleHeading";
import { prepareStanceShin } from "../human-stance/prepareStanceShin";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IBearing } from "./IBearing";
import type { IPostureKey } from "./IPostureKey";
import type { IStanceLive } from "./IStanceLive";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { IStancePlaces } from "./IStancePlaces";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportWindows } from "./ISupportWindows";
import type { ITrunkHold } from "./ITrunkHold";
import { fitStanceRoot } from "./fitStanceRoot";
import { footPoint } from "./footPoint";
import { prepareStanceFeet } from "./prepareStanceFeet";
import { supportSocket } from "./supportSocket";

type Posed = Pick<IStanceLive, "second" | "left" | "posture" | "bones">;
type Hand = IStancePlaces["hands"] extends ReadonlyMap<IBearing, infer T> ? T : never;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** A site's +Y points out of the body, a contact's out of the support. */
const FACING: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };

/**
 * Settle where every bearing part of a supported body is.
 *
 * A part that bears on entry stays. A declared part bears where it is declared.
 * Any other one lands on the floor where the posture has it, at the first key that
 * it bears through.
 *
 * @param props.keys The completed postures, ordered by time.
 * @param props.opened Whether a declared posture replaces the entered one at the start.
 * @param props.stated The bones that the postures move.
 */
export function placeBearings(props: {
  input: ISupportInput;
  measure: IStanceMeasure | undefined;
  windows: ISupportWindows;
  keys: readonly IPostureKey[];
  opened: boolean;
  stated: ReadonlySet<AutoMovieHumanoidBone>;
  pose: (second: number, left: boolean) => Posed;
}): IAutoMovieResult<IStancePlaces, IAutoMovieCompilerFinding, null> {
  const { input, measure, windows: { bearings, flights }, keys, opened, stated, pose } = props;
  const { rig, row, entry, root, bones } = input;
  const start: number = row.interval.start;
  const floor: number = readFloor(input, measure);
  const entered: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform = (local) => Rigid.prepareCompose(root)(local);
  function missing(site: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.support", "reference", site, "a measured body", reason, ["props", "contacts"]);
  }

  const before: Map<IBearing, IBearing> = new Map();
  const kept: Set<IBearing> = new Set();
  const last: Map<IBearing["part"], IBearing> = new Map();
  for (const item of bearings) {
    const prior: IBearing | undefined = last.get(item.part);
    if (prior?.end === item.start) before.set(item, prior);
    last.set(item.part, item);
    if (item.frame) continue;
    const borne: boolean = !opened || entry.some(({ part }: Reader.IContact): boolean => part === item.part) ||
      (row.entryBase === "standing" && item.part.endsWith("Foot"));
    if ((item.start === start && borne) || (prior && prior.end === item.start && kept.has(prior))) kept.add(item);
  }

  const levels: Map<IBearing, IAutoMovieRigidTransform> = new Map();
  const hands: Map<IBearing, Hand> = new Map();
  const trunk: Map<IBearing, ITrunkHold> = new Map();
  const soles: readonly IBearing[] = bearings.filter(isFoot);
  if (soles.length && !measure) return missing(row.performer, "Both legs and soles must be measured.");
  const feet: IStancePlaces["feet"] = measure && soles.length
    ? prepareStanceFeet({ measure, bearings: soles, kept, levels, stated, start, pose }) : undefined;
  const spans: Map<AutoMovieHumanLimb, IAutoMovieVector3> = new Map();
  for (const limb of Object.keys(BODY_LIMBS) as AutoMovieHumanLimb[]) {
    const [upper, , end]: readonly AutoMovieHumanoidBone[] = BODY_LIMBS[limb];
    const top = bones[Index[upper!]], tip = bones[Index[end!]];
    if (top && tip) spans.set(limb, Q.rotateVector(root.rotation, V.subtract(top.worldPosition, tip.worldPosition)));
  }
  const places: IStancePlaces = { floor, kept, levels, hands, trunk, spans, ...(feet && { feet }) };

  for (const item of bearings) {
    const prior: IBearing | undefined = before.get(item);
    if (isFoot(item)) levels.set(item, placeSole(item, prior));
    else if (item.limb) {
      const hand: Hand | undefined = placeHand(item, prior);
      if (!hand) return missing(item.site, "The hand has no measured bearing point.");
      hands.set(item, hand);
    } else {
      const hold: ITrunkHold | undefined = placeTrunk(item, prior);
      if (!hold) return missing(item.site, "The part has no measured surface.");
      trunk.set(item, hold);
    }
  }
  return { success: true, value: places };

  /** The posture that decides where a part lands. */
  function lands(item: IBearing): Posed {
    return pose(keys.find(({ second }: IPostureKey): boolean => item.start <= second && second <= item.end)?.second ?? item.start, false);
  }

  /** The root in the posture in which a part lands, before that part has a place. */
  function rootAt(posed: Posed, item: IBearing, height: (root: IAutoMovieRigidTransform) => number): IAutoMovieRigidTransform {
    const { rotation }: IStanceLive["posture"] = posed.posture;
    if (posed.second === start && !opened) return root;
    const held: readonly IBearing[] = bearings.filter((other: IBearing): boolean =>
      other !== item && other.start <= posed.second && posed.second <= other.end);
    const position: IAutoMovieVector3 | undefined = fitStanceRoot(places, held, posed);
    if (position) return { position, rotation };
    // Out of the air, it comes down where it took off, on the part that lands first.
    const from: number | undefined = flights.find(({ end }): boolean => end === item.start)?.start;
    const left: Posed | undefined = from === undefined ? undefined : pose(from, true);
    const stood: IAutoMovieVector3 | undefined = left && fitStanceRoot(places,
      bearings.filter((other: IBearing): boolean => other.start <= from! && from! <= other.end), left);
    const hips: IAutoMovieVector3 = left && stood
      ? hipsOf({ position: stood, rotation: left.posture.rotation }, left.bones) : hipsOf(root, bones);
    const over: IAutoMovieRigidTransform = { rotation, position: V.subtract(hips, Q.rotateVector(rotation, posed.bones[Index.hips]!.worldPosition)) };
    return { rotation, position: V.addScaled(over.position, UP, floor - height(over)) };
  }

  function placeSole(item: IBearing, prior: IBearing | undefined): IAutoMovieRigidTransform {
    const side: AutoMovieHumanSide = item.part === "leftFoot" ? "left" : "right";
    const foot: IStanceFoot = measure!.feet[side];
    const point: ReturnType<typeof footPoint> = footPoint(item);
    if (item.frame) return point === "sole" ? item.frame : {
      rotation: item.frame.rotation, position: V.subtract(item.frame.position, Q.rotateVector(item.frame.rotation, foot[point])) };
    if (prior) return feet!.level(prior, pose(item.start, true));
    if (kept.has(item)) return measure!.entry.feet[side];
    const posed: Posed = lands(item);
    const ankle: IAutoMovieRigidTransform = Rigid.bone(posed.bones[Index[`${side}Foot`]]!);
    const turned: IAutoMovieQuaternion = Q.multiply(posed.posture.rotation, Q.multiply(ankle.rotation, measure!.soles[side].rotation));
    const since: number = item.pivot ? posed.posture.heading - pose(item.start, true).posture.heading : 0;
    const level: IAutoMovieRigidTransform = placeLevel(ORIGIN, soleHeading({ position: ORIGIN, rotation: turned }) - since, ORIGIN);
    // The ankle of this sole beside its level frame is known, so the frame goes where the posture has the ankle.
    levels.set(item, level);
    const stands: IAutoMovieVector3 = feet!.ankle(item, posed).position;
    const wanted: IAutoMovieVector3 = Rigid.preparePoint(rootAt(posed, item,
      (over: IAutoMovieRigidTransform): number => Rigid.preparePoint(over)(ankle.position).y - stands.y))(ankle.position);
    return { rotation: level.rotation, position: { x: wanted.x - stands.x, y: floor, z: wanted.z - stands.z } };
  }

  function placeHand(item: IBearing, prior: IBearing | undefined): Hand | undefined {
    const tip: AutoMovieHumanoidBone = BODY_LIMBS[item.limb!][2];
    const socket: IAutoMovieRigidTransform | undefined = supportSocket(rig, bones, tip, item.site);
    if (!socket) return undefined;
    function hold(face: IAutoMovieRigidTransform): Hand {
      return { face, contact: socket!.position, goal: Rigid.prepareParent(socket!)({
        position: face.position, rotation: Q.multiply(face.rotation, FACING) }) };
    }
    if (item.frame) return hold(item.frame);
    if (prior) return hands.get(prior);
    const read: (frame: IAutoMovieRigidTransform, own: IAutoMovieResolvedBones) => IAutoMovieRigidTransform = (frame, own) =>
      Rigid.prepareCompose(Rigid.prepareCompose(frame)(Rigid.bone(own[Index[tip]]!)))(socket);
    if (kept.has(item)) {
      const palm: IAutoMovieRigidTransform = read(root, bones);
      return { contact: socket.position, goal: entered(Rigid.bone(bones[Index[tip]]!)),
        face: { position: palm.position, rotation: Q.multiply(palm.rotation, FACING) } };
    }
    const posed: Posed = lands(item);
    const palm: IAutoMovieRigidTransform = read(rootAt(posed, item,
      (over: IAutoMovieRigidTransform): number => read(over, posed.bones).position.y), posed.bones);
    // The palm turns the shortest way until it lies on the floor.
    const flat: IAutoMovieQuaternion = Q.multiply(
      Math3.rotationBetween(Q.rotateVector(palm.rotation, UP), { x: 0, y: -1, z: 0 }), palm.rotation);
    return hold(placeLevel({ ...palm.position, y: floor }, soleHeading({ position: ORIGIN, rotation: flat }), ORIGIN));
  }

  function placeTrunk(item: IBearing, prior: IBearing | undefined): ITrunkHold | undefined {
    const support: Reader.IContact["support"] | undefined = item.support ?? item.inherited?.support ??
      (kept.has(item) ? entry.find(({ part }: Reader.IContact): boolean => part === item.part)?.support : undefined);
    const knee: boolean = item.part === "leftLowerLeg" || item.part === "rightLowerLeg";
    const shin: ITrunkHold["shin"] | undefined = knee && (!support || support.kind === "ground")
      ? prepareStanceShin(rig, item.site, tucks(item)) : null;
    if (shin === undefined || !rigSite(rig, bones, item.site)) return undefined;
    function read(own: IAutoMovieResolvedBones): IAutoMovieRigidTransform {
      return shin ? shin.read(own) : rigSite(rig, own, item.site)!;
    }
    /** How far the touching point lies over the lowest one of its surface. */
    function rise(frame: IAutoMovieRigidTransform): number {
      return shin ? frame.position.y - shin.lowest(frame) : 0;
    }
    function hold(at: IAutoMovieVector3, face: IAutoMovieRigidTransform): ITrunkHold {
      return { item, shin: shin ?? null, read, face,
        place: item.carried ? (second: number, left: boolean): IAutoMovieVector3 => item.carried!(second, left).position : (): IAutoMovieVector3 => at };
    }
    const own: ITrunkHold | undefined = prior && trunk.get(prior);
    if (!item.frame && own) return hold(own.place(item.start, true), own.face);
    if (kept.has(item)) {
      const frame: IAutoMovieRigidTransform = entered(read(bones));
      return hold(frame.position, placeLevel({ ...frame.position, y: frame.position.y - rise(frame) }, 0, ORIGIN));
    }
    const posed: Posed = lands(item);
    const { rotation }: IStanceLive["posture"] = posed.posture;
    const local: IAutoMovieRigidTransform = read(posed.bones);
    if (item.frame) {
      const above: number = rise(Rigid.prepareCompose({ position: ORIGIN, rotation })(local));
      return hold(V.addScaled(item.frame.position, UP, above), item.frame);
    }
    const landed: IAutoMovieRigidTransform = Rigid.prepareCompose(rootAt(posed, item, (over: IAutoMovieRigidTransform): number => {
      const frame: IAutoMovieRigidTransform = Rigid.prepareCompose(over)(local);
      return frame.position.y - rise(frame);
    }))(local);
    const ground: IAutoMovieVector3 = { ...landed.position, y: floor };
    return hold(V.addScaled(ground, UP, rise(landed)), placeLevel(ground, 0, ORIGIN));
  }

  /** Whether the toes of the same leg stay tucked under a knee. */
  function tucks({ part, start: from, end }: IBearing): boolean {
    const foot: IBearing["part"] = part === "leftLowerLeg" ? "leftFoot" : "rightFoot";
    return soles.some((sole: IBearing): boolean => sole.part === foot && footPoint(sole) === "toe" && sole.start <= from && end <= sole.end);
  }
}

function isFoot({ part }: IBearing): boolean {
  return part === "leftFoot" || part === "rightFoot";
}

function hipsOf(root: IAutoMovieRigidTransform, bones: IAutoMovieResolvedBones): IAutoMovieVector3 {
  return Rigid.preparePoint(root)(bones[Index.hips]!.worldPosition);
}

/** The floor under the entered feet or knees, or under a standing root. */
function readFloor({ entry, row, root }: ISupportInput, measure: IStanceMeasure | undefined): number {
  for (const { part, support } of entry) {
    if (support.kind !== "ground" || !(part.endsWith("Foot") || part.endsWith("LowerLeg"))) continue;
    const height: number | undefined = support.frame?.position.y ?? support.height;
    if (height !== undefined) return height;
  }
  if (row.entryBase === "standing" || !measure) return root.position.y;
  return Math.min(measure.entry.feet.left.position.y, measure.entry.feet.right.position.y);
}
