import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../posture/internal/prepareHumanFootSockets";
import { prepareHumanCollidersDistance } from "../posture/internal/prepareHumanCollidersDistance";

/**
 * The kinematic readings of an act's signature: what human-movement studies
 * measure on a performer, read off the displayed bones of a performance.
 *
 * A production checks its own composition with these the way the vocabulary is
 * checked: perform it, then read, at the instants the act's events name, the
 * quantities the literature reports (the trunk's inclination from vertical in
 * the sagittal plane, joint flexions, the whole-body centre of mass, the head's
 * pitch, which feet bear on the floor, the duty factor and the cadence), and
 * compare each with a cited value in a unit test. No reading knows an action;
 * the bounds and their sources belong to the test.
 *
 * ```ts
 * const reader = AutoMovieMotionHumanSignature.read(
 *   performance,
 *   "a",
 *   body,
 *   0,
 * );
 * const trunk = AutoMovieMotionHumanSignature.prepareTrunk(reader);
 * const lean = trunk(t) - trunk(0);
 * ```
 *
 * Conventions: the performer's forward is the heading given to the reader, so a
 * positive inclination tips the shoulders ahead of the hips; a flexion is 0
 * with the joint straight and grows as it folds; a head pitch is positive when
 * the face turns down. A foot bears on the floor when its lowest sole socket
 * (heel, ball or toe) lies within `CONTACT` of the floor's height and is nearly
 * still over it (`SLIDE`). The trunk reading of a quiet stance is not exactly
 * zero on every body, so a lean is read against the same body's standing
 * value.
 */
export namespace AutoMovieMotionHumanSignature {
  /**
   * A reader of one performer.
   *
   * @param motion The performance, or any motion that displays bones.
   * @param subject The performer.
   * @param body Their body.
   * @param yaw The heading their forward is read along, degrees.
   * @returns The reader.
   */
  export function read(
    motion: IAutoMovieMotionHumanSignature.IMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    yaw: number,
  ): IAutoMovieMotionHumanSignature.IReader {
    return { motion, subject, body, yaw };
  }

  /**
   * How near the floor a sole socket bears, metres (the 10 mm skin tolerance
   * plus 10 mm).
   */
  export const CONTACT: number = 0.02;

  /**
   * The least time between two strikes of one foot, seconds (provisional: a
   * sprint's stride lasts about 0.45 s, Mero et al. 1992).
   */
  export const STRIDE: number = 0.25;

  /**
   * The horizontal speed below which a low sole counts as bearing, metres per
   * second (provisional: a fifth of a slow walk's speed).
   */
  export const SLIDE: number = 0.2;

  /**
   * Samples a second for a mean or an extreme over a held posture or a whole
   * act: a body settles or moves its trunk over tenths of a second, so ten a
   * second reads it within the bounds' resolution at a third of a 30 Hz film's
   * frames. Swing clearances and contact events keep their own finer rates.
   */
  export const HELD: number = 10;

  /** The performer's bones at a film second. */
  export function prepareBones(
    reader: IAutoMovieMotionHumanSignature.IBones,
  ): (t: number) => IAutoMovieResolvedBones {
    const { motion, subject }: IAutoMovieMotionHumanSignature.IBones = reader;
    return motion.bones(subject);
  }

  /**
   * A joint centre of the performer.
   *
   * @param reader The performer.
   * @param bone The bone whose joint it is.
   * @returns The reader of world metres at a film second, which throws an
   *   `Error` when the rig lacks the bone.
   */
  export function prepareJoint(
    reader: IAutoMovieMotionHumanSignature.IBones,
    bone: AutoMovieHumanoidBone,
  ): (t: number) => IAutoMovieVector3 {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const placed: Placed = preparePlaced(bone);
    return (t: number): IAutoMovieVector3 => placed(bones(t));
  }

  /** A heading's forward on the floor. */
  export function forward(yaw: number): IAutoMovieVector3 {
    const r: number = (yaw * Math.PI) / 180;
    return { x: Math.sin(r), y: 0, z: Math.cos(r) };
  }

  /**
   * The trunk's inclination: the line from the hip joints' midpoint to the
   * shoulder joints' midpoint against the vertical, in the sagittal plane,
   * degrees, positive forward. These are the landmarks gait and squat studies
   * take for the trunk segment (the greater trochanters and the acromia, or the
   * joint centres under them), and in ideal standing alignment the plumb line
   * passes through both, so a quiet stance reads about 0 (Kendall, McCreary,
   * Provance, Rodgers and Romani 2005, Muscles: Testing and Function, 5th
   * ed.).
   */
  export function prepareTrunk(
    reader: IAutoMovieMotionHumanSignature.IHeading,
  ): (t: number) => number {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const leftHip: Placed = preparePlaced("leftUpperLeg");
    const rightHip: Placed = preparePlaced("rightUpperLeg");
    const leftShoulder: Placed = preparePlaced("leftUpperArm");
    const rightShoulder: Placed = preparePlaced("rightUpperArm");
    const f: IAutoMovieVector3 = forward(reader.yaw);
    return (t: number): number => {
      const posed: IAutoMovieResolvedBones = bones(t);
      const l: IAutoMovieVector3 = leftHip(posed);
      const r: IAutoMovieVector3 = rightHip(posed);
      const sl: IAutoMovieVector3 = leftShoulder(posed);
      const sr: IAutoMovieVector3 = rightShoulder(posed);
      const v: IAutoMovieVector3 = {
        x: (sl.x + sr.x) / 2 - (l.x + r.x) / 2,
        y: (sl.y + sr.y) / 2 - (l.y + r.y) / 2,
        z: (sl.z + sr.z) / 2 - (l.z + r.z) / 2,
      };
      return (Math.atan2(v.x * f.x + v.z * f.z, v.y) * 180) / Math.PI;
    };
  }

  /**
   * The angle a distal segment turns from its proximal one at a joint: 0
   * straight, degrees.
   */
  export function flexion(
    proximal: IAutoMovieVector3,
    centre: IAutoMovieVector3,
    distal: IAutoMovieVector3,
  ): number {
    const a: IAutoMovieVector3 = {
      x: centre.x - proximal.x,
      y: centre.y - proximal.y,
      z: centre.z - proximal.z,
    };
    const b: IAutoMovieVector3 = {
      x: distal.x - centre.x,
      y: distal.y - centre.y,
      z: distal.z - centre.z,
    };
    const c: number =
      (a.x * b.x + a.y * b.y + a.z * b.z) /
      (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z));
    return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  }

  /** A knee's flexion, degrees. */
  export function prepareKnee(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    return side === "left"
      ? prepareFlexion(reader, "leftUpperLeg", "leftLowerLeg", "leftFoot")
      : prepareFlexion(reader, "rightUpperLeg", "rightLowerLeg", "rightFoot");
  }

  /** A hip's flexion: the thigh's turn from the trunk's line, degrees. */
  export function prepareHip(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    // The trunk's line continued through the hip: straight is no flexion.
    return side === "left"
      ? prepareFlexion(reader, "neck", "leftUpperLeg", "leftLowerLeg")
      : prepareFlexion(reader, "neck", "rightUpperLeg", "rightLowerLeg");
  }

  /** An elbow's flexion, degrees. */
  export function prepareElbow(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    return side === "left"
      ? prepareFlexion(reader, "leftUpperArm", "leftLowerArm", "leftHand")
      : prepareFlexion(reader, "rightUpperArm", "rightLowerArm", "rightHand");
  }

  /*
   * The flexion at the middle of three joints of the performer.
   */
  function prepareFlexion(
    reader: IAutoMovieMotionHumanSignature.IBones,
    proximal: AutoMovieHumanoidBone,
    centre: AutoMovieHumanoidBone,
    distal: AutoMovieHumanoidBone,
  ): (t: number) => number {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const above: Placed = preparePlaced(proximal);
    const middle: Placed = preparePlaced(centre);
    const below: Placed = preparePlaced(distal);
    return (t: number): number => {
      const posed: IAutoMovieResolvedBones = bones(t);
      return flexion(above(posed), middle(posed), below(posed));
    };
  }

  /**
   * The head's pitch: how far its forward axis points below the horizon,
   * degrees.
   */
  export function prepareHead(
    reader: IAutoMovieMotionHumanSignature.IBones,
  ): (t: number) => number {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    return (t: number): number => {
      const b: IAutoMovieResolvedBone | undefined =
        bones(t)[AutoMovieEngineBoneIndex.head];
      if (b === undefined) throw new Error("No head");
      const f: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        b.worldRotation,
        {
          x: 0,
          y: 0,
          z: 1,
        },
      );
      return (Math.asin(Math.max(-1, Math.min(1, -f.y))) * 180) / Math.PI;
    };
  }

  /**
   * The whole-body centre of mass of the performer, world metres, on the body's
   * own mass model (`body.massModel`, built once with the body).
   */
  export function prepareCentre(
    reader: IAutoMovieMotionHumanSignature.IReader,
  ): (t: number) => IAutoMovieVector3 {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const place: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
        reader.body.massModel,
      );
    return (t: number): IAutoMovieVector3 => place(bones(t));
  }

  /** The lowest sole socket of a foot, world metres. */
  export function prepareSole(
    reader: IAutoMovieMotionHumanSignature.IReader,
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieVector3 {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(reader.body, side);
    return (t: number): IAutoMovieVector3 =>
      sockets(bones(t))
        .map((s: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 => s.point)
        .reduce(
          (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 =>
            b.y < a.y ? b : a,
        );
  }

  /**
   * Whether a foot bears on a floor at a height: its lowest sole socket is
   * within `CONTACT` of the floor and moves over it slower than `SLIDE`. A
   * swinging foot passes as little as 13 mm over the floor at mid-swing (Winter
   * 1992, Phys Ther 72:45, the minimum toe clearance), so height alone would
   * count it as a contact; a bearing foot is still.
   *
   * @param reader The performer.
   * @param side The foot.
   * @param floor The floor's height under it, metres; 0 when absent.
   * @param origin The first instant of a series the caller reads at 120 Hz or a
   *   divisor of it (`times(origin, …)`). When the film second read is an
   *   instant of the 120 Hz series from it, the speed is read on that series'
   *   own neighbours, the instants the caller reads anyway, in place of the
   *   second less and plus a 120th, which binary rounding puts beside them.
   *   Absent, the latter.
   * @returns The reader of whether the foot bears at a film second.
   */
  export function prepareBears(
    reader: IAutoMovieMotionHumanSignature.IReader,
    side: AutoMovieHumanSide,
    floor: number = 0,
    origin?: number,
  ): (t: number) => boolean {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const { body, motion }: IAutoMovieMotionHumanSignature.IReader = reader;
    const placed: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    function sockets(t: number): IAutoMovieVector3[] {
      return placed(bones(t)).map(
        (s: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 => s.point,
      );
    }
    const h: number = 1 / 120;
    return (t: number): boolean => {
      const here: IAutoMovieVector3[] = sockets(t);
      let low: number = 0;
      for (let i: number = 0; i < here.length; ++i)
        if (here[i]!.y < here[low]!.y) low = i;
      if (here[low]!.y - floor > CONTACT) return false;

      // The same socket a moment either side, so a heel handing the load to
      // the ball does not read as a slide.
      const k: number =
        origin === undefined ? 0 : Math.round((t - origin) * 120);
      const on: boolean =
        origin !== undefined && k >= 1 && origin + k / 120 === t;
      const start: number = Math.max(0, on ? origin! + (k - 1) / 120 : t - h);
      const end: number = Math.min(
        motion.end,
        on ? origin! + (k + 1) / 120 : t + h,
      );
      const a: IAutoMovieVector3 = sockets(start)[low]!;
      const b: IAutoMovieVector3 = sockets(end)[low]!;
      const span: number = end - start;
      return span <= 0 || Math.hypot(b.x - a.x, b.z - a.z) / span <= SLIDE;
    };
  }

  /**
   * Instants from `start` to `end` at a rate, each `start + k / rate` from its
   * index: two series from one `start` whose rates divide one another share
   * their common instants bit for bit (`k / 30` is `4k / 120`), where a running
   * sum's rounding would have a film resolved twice at one instant.
   */
  export function times(
    start: number,
    end: number,
    rate: number = 60,
  ): number[] {
    const out: number[] = [];
    for (let k: number = 0; start + k / rate <= end + 1e-9; k++)
      out.push(start + k / rate);
    return out;
  }

  /**
   * The gait over a window of steady travel.
   *
   * @param reader The performer.
   * @param start The window's start, seconds.
   * @param end The window's end, seconds.
   * @param rate Samples per second.
   * @returns The duty factor, the cadence and the strikes.
   */
  export function gait(
    reader: IAutoMovieMotionHumanSignature.IReader,
    start: number,
    end: number,
    rate: number = 120,
  ): IAutoMovieMotionHumanSignature.IGait {
    const ts: number[] = times(start, end, rate);
    const strikes: IAutoMovieMotionHumanSignature.IGait["strikes"] = [];
    let bearing: number = 0;
    for (const side of ["left", "right"] as const) {
      const bears: (t: number) => boolean = prepareBears(
        reader,
        side,
        0,
        start,
      );
      let before: boolean | undefined;
      let last: number | undefined;
      for (const t of ts) {
        const borne: boolean = bears(t);
        if (borne) bearing++;

        // A foot strikes once a stride: a contact that flickers within a
        // quarter second of the same foot's last strike (a heel handing the
        // load to the ball) is the same footfall.
        if (
          before === false &&
          borne &&
          (last === undefined || t - last >= STRIDE)
        ) {
          strikes.push({ time: t, side });
          last = t;
        }
        before = borne;
      }
    }
    strikes.sort((a, b): number => a.time - b.time);
    return {
      duty: bearing / (2 * ts.length),

      // Steps a minute from the mean interval between strikes, which a
      // window a few steps long would quantise if strikes were counted.
      cadence:
        strikes.length < 2
          ? 0
          : (60 * (strikes.length - 1)) /
            (strikes[strikes.length - 1]!.time - strikes[0]!.time),
      strikes,
    };
  }

  /**
   * The peak speed of a joint centre over a window, metres per second, by
   * central differences at 240 Hz: at each instant of the 240 Hz series from
   * the window's start (`times`), the displacement between the series' own
   * neighbours over the time between them. Neighbouring differences share their
   * instants, so each instant of the series, and one past either end, is read
   * once; an instant less and plus a 240th would lie beside the series by
   * binary rounding and be read apart.
   *
   * @param reader The performer.
   * @param bone The bone whose joint it is.
   * @returns The reader of the peak speed over a window, from its start to its
   *   end, seconds.
   */
  export function prepareSpeed(
    reader: IAutoMovieMotionHumanSignature.IBones,
    bone: AutoMovieHumanoidBone,
  ): (start: number, end: number) => number {
    const rate: number = 240;
    const { motion }: IAutoMovieMotionHumanSignature.IBones = reader;
    const joint: (t: number) => IAutoMovieVector3 = prepareJoint(reader, bone);
    return (start: number, end: number): number => {
      const first: number = Math.max(1 / rate, start);
      const count: number = times(
        first,
        Math.min(end, motion.end - 1 / rate),
        rate,
      ).length;
      if (count === 0) return 0;

      // The series' instant k, from -1 to count, inside the motion, each read
      // once: the difference at k spans k - 1 to k + 1.
      const instants: number[] = [];
      for (let k: number = -1; k <= count; k++)
        instants.push(
          Math.min(motion.end, Math.max(0, first + k / rate)),
        );
      const points: IAutoMovieVector3[] = instants.map(
        (t: number): IAutoMovieVector3 => joint(t),
      );
      let peak: number = 0;
      for (let k: number = 0; k < count; k++) {
        const a: IAutoMovieVector3 = points[k]!;
        const b: IAutoMovieVector3 = points[k + 2]!;
        peak = Math.max(
          peak,
          Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) /
            (instants[k + 2]! - instants[k]!),
        );
      }
      return peak;
    };
  }

  /**
   * A region of the performer's body placed on their displayed bones.
   *
   * @param reader The performer.
   * @param name The region.
   * @returns The reader of world metres at a film second, which throws an
   *   `Error` when the rig lacks the region's bone.
   */
  export function prepareRegion(
    reader: IAutoMovieMotionHumanSignature.IRegion,
    name: AutoMovieHumanoidRegion,
  ): (t: number) => IAutoMovieVector3 {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const frame = reader.body.surfaces.regions[name];
    const index: number = AutoMovieEngineBoneIndex[frame.bone];
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        frame,
      );
    return (t: number): IAutoMovieVector3 => {
      const bone: IAutoMovieResolvedBone | undefined = bones(t)[index];
      if (bone === undefined) throw new Error(`No ${frame.bone}`);
      return place(bone).point;
    };
  }

  /**
   * How far apart two performers are: the least signed distance from any joint
   * centre of either to the other's colliders, metres, negative when a joint
   * lies inside the other body.
   *
   * @param reader One performer.
   * @param partner The other, in the same motion.
   * @returns The reader of the least distance at a film second.
   */
  export function prepareApart(
    reader: IAutoMovieMotionHumanSignature.IReader,
    partner: IAutoMovieMotionHumanSignature.IReader,
  ): (t: number) => number {
    const bones: (t: number) => IAutoMovieResolvedBones = prepareBones(reader);
    const others: (t: number) => IAutoMovieResolvedBones =
      prepareBones(partner);
    const distanceTo: ReturnType<typeof prepareHumanCollidersDistance> =
      prepareHumanCollidersDistance(partner.body);
    const distanceFrom: ReturnType<typeof prepareHumanCollidersDistance> =
      prepareHumanCollidersDistance(reader.body);
    return (t: number): number => {
      const mine = bones(t);
      const theirs = others(t);
      const intoTheirs: ReturnType<typeof distanceTo> = distanceTo(theirs);
      const intoMine: ReturnType<typeof distanceFrom> = distanceFrom(mine);
      let least: number = Infinity;
      for (const bone of mine)
        if (bone !== undefined)
          least = Math.min(least, intoTheirs(bone.worldPosition).distance);
      for (const bone of theirs)
        if (bone !== undefined)
          least = Math.min(least, intoMine(bone.worldPosition).distance);
      return least;
    };
  }

  /** The mean of a reading over instants. */
  export function mean(
    ts: readonly number[],
    read: (t: number) => number,
  ): number {
    return (
      ts.reduce((s: number, t: number): number => s + read(t), 0) / ts.length
    );
  }
}

/*
 * A joint centre on the bones of a moment, world metres.
 */
type Placed = (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;

/*
 * A joint centre on the bones of a moment.
 */
function preparePlaced(bone: AutoMovieHumanoidBone): Placed {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const found: IAutoMovieResolvedBone | undefined = bones[index];
    if (found === undefined) throw new Error(`No ${bone}`);
    return found.worldPosition;
  };
}
