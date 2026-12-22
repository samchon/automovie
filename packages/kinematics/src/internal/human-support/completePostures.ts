import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lumbopelvicRhythm } from "../human-action/lumbopelvicRhythm";
import { soleHeading } from "../human-gait/soleHeading";
import { prepareStanceShin } from "../human-stance/prepareStanceShin";
import { rigSite } from "../performance/retainedRigs";
import type { IBearing } from "./IBearing";
import type { IPostureKey } from "./IPostureKey";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportWindows } from "./ISupportWindows";
import { leanOver } from "./leanOver";
import { levelEntry } from "./levelEntry";
import { massCentre } from "./massCentre";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const TRUNK: ReadonlySet<Reader.IContact["part"]> = new Set(["seat", "back", "chest", "leftLowerLeg", "rightLowerLeg"]);

function legs(side: AutoMovieHumanSide): readonly Bone[] {
  return [`${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`, `${side}Toes`];
}

/**
 * State what the declared postures leave to their supports.
 *
 * The first and the last key hold the ends of the action. A body that comes onto
 * its seat or knees, or leaves them, passes a posture there. A leg that no key
 * states kneels on a vertical thigh, sits with a square hip and knee, or
 * straightens where only feet are left. Unless a key turns the body, it faces the
 * way of the seat it comes onto. The trunk leans until the mass is over the
 * feet when they give the seat up or take it.
 *
 * @param entered The posture on entry.
 * @param authored The declared keys, ordered by time.
 */
export function completePostures(
  input: ISupportInput, windows: ISupportWindows, entered: IPostureKey, authored: readonly IPostureKey[],
): IPostureKey[] {
  const { rig, entry, end } = input;
  const start: number = entered.second;
  const { bearings, flights } = windows;
  const keys: IPostureKey[] = authored.map((key: IPostureKey): IPostureKey => ({ ...key, joints: { ...key.joints } }));
  if (keys[0]?.second !== start) keys.unshift(entered);
  if (keys.at(-1)!.second !== end) keys.push({ ...keys.at(-1)!, second: end, stop: true, joints: { ...keys.at(-1)!.joints } });
  const own: Set<IPostureKey> = new Set();
  for (const { part, start: lands, end: leaves } of bearings) {
    if (!TRUNK.has(part)) continue;
    for (const second of [lands, leaves]) {
      const k: number = keys.findIndex((key: IPostureKey): boolean => key.second >= second);
      if (keys[k]!.second === second) {
        // The root goes over from one law to another there, so it rests, unless it flies.
        if (!flights.some((flight): boolean => flight.start === second || flight.end === second)) keys[k]!.stop = true;
        continue;
      }
      const like: IPostureKey = keys[second === lands ? k : k - 1]!;
      const passed: IPostureKey = { ...like, second, stop: true, joints: { ...like.joints } };
      own.add(passed);
      keys.splice(k, 0, passed);
    }
  }
  for (const { part, frame, start: lands } of bearings) {
    if (part !== "seat" || !frame || lands === start) continue;
    const turn: number = Math3.shortestDegrees(soleHeading(frame) - soleHeading(input.root));
    for (const key of keys) if (key.second >= lands && key.yaw === 0) key.yaw = turn;
  }

  const before: ReadonlySet<Reader.IContact["part"]> = new Set(entry.map(({ part }: Reader.IContact) => part));
  const rested: boolean = [...before].some((part) => TRUNK.has(part));
  for (const key of keys) {
    if (key === entered) continue;
    const held: readonly IBearing[] = bearings.filter((item: IBearing): boolean => item.start <= key.second && key.second <= item.end);
    const knees: readonly AutoMovieHumanSide[] = SIDES.filter((side) => held.some(({ part }: IBearing): boolean => part === `${side}LowerLeg`));
    const trunk: boolean = held.some(({ part }: IBearing): boolean => TRUNK.has(part));
    const sits: boolean = held.some(({ part }: IBearing): boolean => part === "seat");
    for (const side of SIDES) {
      if (legs(side).some((bone: Bone): boolean => key.joints[bone] !== undefined)) continue;
      const foot: boolean = held.some(({ part }: IBearing): boolean => part === `${side}Foot`);
      if (knees.includes(side)) {
        if (before.has(`${side}LowerLeg`)) continue;
        const bent = prepareStanceShin(rig, side === "left" ? "kneeLeft" : "kneeRight", true)?.flexion;
        state(key, side, [0, bent?.knee ?? 90, bent?.ankle ?? 0, bent?.toe ?? 0]);
      } else if ((knees.length && foot) || (sits && !before.has("seat"))) state(key, side, [90, 90, 0, 0]);
      else if (!trunk && rested && foot) state(key, side, [0, 0, 0, 0]);
    }
  }
  for (const key of own) {
    const seat: IBearing | undefined = bearings.find(({ part, start: a, end: b }: IBearing): boolean =>
      part === "seat" && (a === key.second || b === key.second));
    if (seat) tip(key, seat);
  }
  return keys;

  function state(key: IPostureKey, side: AutoMovieHumanSide, flexions: readonly number[]): void {
    for (const [i, bone] of legs(side).entries()) if (rig.parents.has(bone)) key.joints[bone] = [flexions[i]!, 0, 0];
  }

  function tip(key: IPostureKey, seat: IBearing): void {
    const joints: Map<Bone, IAutoMovieJointPose> = new Map(input.joints.map((joint) => [joint.bone, joint]));
    for (const bone of Object.keys(key.joints) as Bone[]) {
      const [flexion, abduction, twist]: readonly [number, number, number] = key.joints[bone]!;
      joints.set(bone, { bone, flexion, abduction, twist });
    }
    const bones: IAutoMovieResolvedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...joints.values()] });
    const socket: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, "seat");
    const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(input.root);
    const enteredSeat: IAutoMovieRigidTransform | undefined = rigSite(rig, input.bones, "seat");
    const place: IAutoMovieVector3 | undefined = seat.frame?.position ?? (enteredSeat && world(enteredSeat.position));
    const all = massCentre(rig, bones);
    if (!socket || !place || !all) return;
    // Up and ahead are the world's, for the body as the key turns it.
    const rotation: IAutoMovieQuaternion = Q.multiply(Q.multiply(levelEntry(input).frame.rotation,
      Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(key.yaw)), Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(key.pitch));
    const level: (offset: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.prepareLocalPoint({ position: { x: 0, y: 0, z: 0 },
      rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(soleHeading({ position: place, rotation })) });
    const soles: number[] = [];
    for (const side of SIDES) {
      const item: IBearing | undefined = bearings.find((one: IBearing): boolean =>
        one.part === `${side}Foot` && one.start <= key.second && key.second <= one.end);
      if (!item) continue;
      const suffix: string = side === "left" ? "Left" : "Right";
      for (const name of ["heel", "toe"]) {
        const at: IAutoMovieRigidTransform | undefined = rigSite(rig, input.bones, name + suffix);
        const bearing: IAutoMovieRigidTransform | undefined = rigSite(rig, input.bones, item.site);
        if (!at || !bearing || !input.bones[Index[`${side}Foot`]]) continue;
        const moved: IAutoMovieVector3 = item.frame && item.start > start
          ? V.subtract(item.frame.position, world(bearing.position)) : { x: 0, y: 0, z: 0 };
        soles.push(level(V.subtract(V.add(world(at.position), moved), place)).z);
      }
    }
    if (!soles.length) return;
    const ahead: number = level(Q.rotateVector(rotation, V.subtract(all.centre, socket.position))).z;
    const wanted: number = Math.max(Math.min(...soles), Math.min(Math.max(...soles), ahead));
    if (wanted === ahead) return;
    // The pelvis turns about the seat and carries the spine. A joint that the body lacks leaves its share to the one below.
    const hinges: { bone: Bone; at: IAutoMovieVector3; turn: number }[] = [
      { bone: "hips", at: socket.position, turn: lumbopelvicRhythm.pelvisShare }];
    for (const [bone, turn] of [["spine", lumbopelvicRhythm.lumbarShare], ["chest", lumbopelvicRhythm.thoracicShare]] as const) {
      const joint: IAutoMovieResolvedBone | null | undefined = bones[Index[bone]];
      if (joint) hinges.push({ bone, at: joint.worldPosition, turn });
      else hinges.at(-1)!.turn += turn;
    }
    const moments: readonly IAutoMovieVector3[] = hinges.map(({ bone, at }): IAutoMovieVector3 => {
      const carried = massCentre(rig, bones, (own: Bone): boolean => hangsOn(own, bone));
      return carried ? V.scale(V.subtract(carried.centre, at), carried.mass / all.mass) : { x: 0, y: 0, z: 0 };
    });
    const parts: leanOver.IPart[] = hinges.flatMap((_, k): leanOver.IPart[] => {
      // What the next joint turns about itself is not turned here.
      const own: IAutoMovieVector3 = level(Q.rotateVector(rotation, k + 1 < hinges.length ? V.subtract(moments[k]!, moments[k + 1]!) : moments[k]!));
      const share: number = hinges.slice(0, k + 1).reduce((sum, { turn }) => sum + turn, 0);
      return own.y !== 0 || own.z !== 0 ? [{ share, up: own.y, ahead: own.z }] : [];
    });
    if (!parts.length) return;
    const lean: number = leanOver(parts, wanted - ahead + parts.reduce((sum, part) => sum + part.ahead, 0));
    for (const { bone, turn } of hinges.slice(1)) add(bone, turn * lean);
    key.pitch += hinges[0]!.turn * lean;
    for (const side of SIDES) add(`${side}UpperLeg`, hinges[0]!.turn * lean);

    /** Whether a joint of the trunk carries a bone. The legs stay on the ground. */
    function hangsOn(own: Bone, joint: Bone): boolean {
      if (SIDES.some((side) => legs(side).includes(own))) return false;
      let bone: Bone | null | undefined = own;
      while (bone && bone !== joint) bone = rig.parents.get(bone);
      return bone === joint;
    }
    function add(bone: Bone, degrees: number): void {
      if (!rig.parents.has(bone)) return;
      const joint: IAutoMovieJointPose | undefined = joints.get(bone);
      key.joints[bone] = [(joint?.flexion ?? 0) + degrees, joint?.abduction ?? 0, joint?.twist ?? 0];
    }
  }
}
