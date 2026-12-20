import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { strict as assert } from "node:assert";

import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/**
 * Check every hand grip on a prop, in every action of every performer: what a
 * hand grips stays where the hand took it.
 *
 * A grip window names the prop and, for a moving part such as a cart's handle
 * or a door's pull, the part's point. From the window's first instant to its
 * last, that point keeps its place in the gripping hand's frame, moved only by
 * the window's declared in-hand motion, within the
 * distance a contact site may lie from where it is held
 * (`AutoMovieCoreFilmTolerance.SITE`). A hand that slides along a handle, lets
 * a cart roll ahead or lags a door leaf breaks it.
 *
 * Each window is read at every 120 Hz sample and its ends; the samples search
 * for counterexamples and prove nothing between them.
 */
export namespace checkPropGrips {
  /** The scenes whose handled props this reads, on every published take. */
  export const SCENES: readonly string[] = [
    "heavy-push",
    "workshop",
    "load-the-washer",
    "driving-a-screw",
    "wardrobe-change",
    "car-trip",
    "kitchen-prep-and-clear",
    "rowing",
    "parkour",
    "ball-yard",
  ];

  /** The played takes it reads. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.map(
    (scene: string): checkSceneTakes.IReader => ({ scene, takes: [0, 1, 2, 3], read }),
  );

  /** The worst slip of one grip window. */
  export interface ISlip {
    /** The performer. */
    subject: string;

    /** The action holding the grip. */
    action: string;

    /** The gripping hand. */
    hand: AutoMovieHumanoidBone;

    /** The gripped prop, and its point when the grip names one. */
    prop: string;

    /** Film second of the worst slip. */
    time: number;

    /** Metres the gripped point moved in the hand's frame. */
    slip: number;
  }

  /**
   * Measure every hand grip window of every performer.
   *
   * @param performance The played performance.
   * @param subjects The performers to read.
   * @returns Each window's worst slip.
   */
  export function measure(
    performance: AutoMovieMotionHumanPerformance,
    subjects: readonly string[],
  ): ISlip[] {
    const slips: ISlip[] = [];
    for (const subject of subjects) {
      const bones: (t: number) => IAutoMovieResolvedBones = performance.bones(subject);
      for (const segment of performance.segments(subject))
        for (const contact of segment.motion.contacts) {
          const slip: ISlip | null = window(performance, subject, bones, segment, contact);
          if (slip !== null) slips.push(slip);
        }
    }
    return slips;
  }
}

function read(played: checkSceneTakes.IPlayed): void {
  const subjects: string[] = played.composition.performers.map(({ subject }) => subject);
  const slips: checkPropGrips.ISlip[] = checkPropGrips.measure(played.performance, subjects);
  const broken: checkPropGrips.ISlip[] = slips.filter(
    ({ slip }: checkPropGrips.ISlip): boolean => slip > AutoMovieCoreFilmTolerance.SITE,
  );
  assert.equal(
    broken.length,
    0,
    `${played.take.label}: ` +
      broken.map(({ subject, action, hand, prop, time, slip }) =>
        `${subject}.${action} ${hand} slips ${(slip * 1000).toFixed(3)} mm on ${prop} at ${time.toFixed(4)} s`,
      ).join(", "),
  );
}

function window(
  performance: AutoMovieMotionHumanPerformance,
  subject: string,
  bones: (t: number) => IAutoMovieResolvedBones,
  segment: IAutoMovieMotionHumanSegment,
  contact: IAutoMovieMotionHumanPreparedContact,
): checkPropGrips.ISlip | null {
  const { part, kind, support } = contact;
  if (kind !== "grip" || support.kind !== "prop") return null;
  if (part !== "leftHand" && part !== "rightHand") return null;
  const from: number = segment.offset + contact.start * segment.motion.end;
  const to: number = segment.offset + contact.end * segment.motion.end;
  if (!(to > from)) return null;
  const point: string | undefined = support.point;
  const site = point === undefined ? undefined : performance.site(support.subject, point);
  const frame = performance.prop(support.subject);
  const held = (time: number): IAutoMovieVector3 =>
    site === undefined ? frame(time).position : requireSceneResult(site(time)).position;
  const local = (time: number): IAutoMovieVector3 => {
    const hand: IAutoMovieResolvedBone | undefined = bones(time)[AutoMovieGeometryBoneIndex[part]];
    assert(hand, `${subject} has a ${part}`);
    return AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(hand.worldRotation),
      AutoMovieGeometryVector3.subtract(held(time), hand.worldPosition),
    );
  };
  const taken: IAutoMovieVector3 = local(from);
  // A declared in-hand motion moves the held object in the hand's frame:
  // position R_d p + t_d at each share of the window.
  const expected = (time: number): IAutoMovieVector3 => {
    if (contact.inHand === undefined) return taken;
    const moved = contact.inHand((time - from) / (to - from));
    return AutoMovieGeometryVector3.add(AutoMovieGeometryQuaternion.rotateVector(moved.rotation, taken), moved.position);
  };
  let worst: checkPropGrips.ISlip = {
    subject,
    action: segment.name,
    hand: part,
    prop: point === undefined ? support.subject : `${support.subject}.${point}`,
    time: from,
    slip: 0,
  };
  const times: number[] = [to];
  for (let i: number = 1; from + i / RATE < to; ++i) times.push(from + i / RATE);
  for (const time of times) {
    const slip: number = AutoMovieGeometryVector3.distance(local(time), expected(time));
    if (slip > worst.slip) worst = { ...worst, time, slip };
  }
  if (segment.name.startsWith("rideSeated") && to - from > 2) {
    const rows: string[] = [];
    for (let i: number = 0; i <= 30; ++i) {
      const time: number = worst.time + (i - 15) / 120;
      const now: IAutoMovieVector3 = local(time);
      const all = bones(time);
      const hand = all[AutoMovieGeometryBoneIndex[part]]!;
      const body = all[AutoMovieGeometryBoneIndex.hips]!;
      const inverse = AutoMovieGeometryQuaternion.inverse(frame(time).rotation);
      const seat = AutoMovieGeometryQuaternion.rotateVector(inverse, AutoMovieGeometryVector3.subtract(body.worldPosition, frame(time).position));
      const grip = AutoMovieGeometryQuaternion.rotateVector(inverse, AutoMovieGeometryVector3.subtract(held(time), frame(time).position));
      const wrist = AutoMovieGeometryQuaternion.rotateVector(inverse, AutoMovieGeometryVector3.subtract(hand.worldPosition, frame(time).position));
      rows.push(`${time.toFixed(3)} slip ${(AutoMovieGeometryVector3.distance(now, expected(time)) * 1000).toFixed(1)} local ${[now.x, now.y, now.z].map((v) => (v * 1000).toFixed(1)).join(",")} wrist ${[wrist.x, wrist.y, wrist.z].map((v) => v.toFixed(4)).join(",")} grip ${[grip.x, grip.y, grip.z].map((v) => v.toFixed(4)).join(",")} hips ${[seat.x, seat.y, seat.z].map((v) => v.toFixed(4)).join(",")} turn ${(AutoMovieGeometryQuaternion.angle(AutoMovieGeometryQuaternion.multiply(inverse, hand.worldRotation), AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(frame(from).rotation), bones(from)[AutoMovieGeometryBoneIndex[part]]!.worldRotation)) * 180 / Math.PI).toFixed(1)}`);
    }
    console.log(`DIAG ${subject} ${segment.name} ${segment.offset.toFixed(3)} ${from.toFixed(3)}-${to.toFixed(3)} worst ${(worst.slip * 1000).toFixed(1)} at ${worst.time.toFixed(3)}\n${rows.join("\n")}`);
  }
  return worst;
}
