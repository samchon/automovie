import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBallPlayHold,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import assert from "node:assert/strict";

import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

interface IFlight {
  subject: string;
  launch: number;
  capturedAt: number | undefined;
}

interface IHand {
  gap: number;
  local: IAutoMovieVector3;
}

type Hands = Partial<Record<AutoMovieHumanSide, IHand>>;
type Probe = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance>;

/** The film clock precision used for coincident grip and launch events, seconds. */
const CLOCK: number = 1e-9;

/** Read the two catches on the displayed ball, including the subsequent carry. */
export function checkBallYard({ composition, performance }: checkSceneTakes.IPlayed): void {
  const object = composition.objects?.find(({ subject }) => subject === "handball");
  assert(object, "missing handball");
  const ball = sceneAffordanceFrame.prepare(performance, SceneArchetype.model(object), "handball");
  const edges = new Map<number, IAutoMovieVector3>();
  const center = (time: number): IAutoMovieVector3 => {
    const point = ball(time)("grip").pose.translation;
    edges.set(time, point);
    return point;
  };
  const diameter = ball(0)("grip").site.aperture;
  assert(diameter !== undefined && diameter > 0, "handball has no diameter");
  const radius = diameter / 2;
  const holds = performance.play("handball").events.filter((event) => event.kind === "hold");
  const flights = performance.flights("handball").map(({ source, launch, capturedAt }) =>
    ({ subject: source.subject, launch, capturedAt }));
  checkTransfers(holds, flights, performance.end, center);
  for (const hold of holds) {
    const segments = performance.segments(hold.subject);
    const body = segments[0]!.context.body;
    const bones = performance.bones(hold.subject);
    const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
    const probes = new Map<IAutoMoviePhysicalShape, Probe>();
    const hand = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/;
    for (const segment of body.colliders.segments)
      if (hand.test(segment.bone))
        for (const shape of segment.shapes)
          if (!probes.has(shape))
            probes.set(shape, AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape));
    const cues = segments.flatMap(({ entryTime, end, offset, motion }) =>
      [entryTime, end, ...motion.events.map(({ time }) => offset + time)]);
    checkPossession(hold, performance.end, cues, (time, sides) => {
      const point = edges.get(time) ?? ball(time)("grip").pose.translation;
      const pose = bones(time);
      const placed = place(pose);
      const hands: Hands = {};
      for (const side of sides) {
        const wrist = pose[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
        let gap = Infinity;
        for (const segment of placed) {
          if (!segment.bone.startsWith(side) || !hand.test(segment.bone)) continue;
          for (const shape of segment.shapes) {
            const distance = probes.get(shape)!(segment.pose);
            gap = Math.min(gap, distance(point, point) - radius);
          }
        }
        hands[side] = {
          gap,
          local: AutoMovieCoreRigidTransform.prepareLocalPoint({
            position: wrist.worldPosition,
            rotation: wrist.worldRotation,
          })(point),
        };
      }
      return hands;
    });
  }
}

/** The two authored throws last half a second and six tenths of a second. */
export function checkTransfers(
  holds: readonly IAutoMovieMotionHumanBallPlayHold[],
  flights: readonly IFlight[],
  end: number,
  center: (time: number) => IAutoMovieVector3,
): void {
  assert.deepEqual(holds.map(({ subject }) => subject), ["th", "ca", "ki"], "handball custody");
  assert.deepEqual(flights.map(({ subject }) => subject), ["th", "ca"], "handball launches");
  assert(!holds[0]!.caught && holds[2]!.end >= end, "handball pickup and final carry");
  for (const [index, duration] of [0.5, 0.6].entries()) {
    const { launch, capturedAt } = flights[index]!;
    const receiver = holds[index + 1]!;
    assert(capturedAt !== undefined && receiver.caught, `${receiver.subject} missed the catch`);
    assert(Math.abs(launch - holds[index]!.end) <= CLOCK, "handball released outside its hold");
    assert(Math.abs(capturedAt - launch - duration) <= CLOCK, "handball interception time");
    assert(Math.abs(receiver.start - capturedAt) <= CLOCK, "handball custody starts off the catch");
    for (const time of [launch, capturedAt]) {
      const at = center(time);
      for (const direction of [-1, 1]) {
        // Check both one-sided limits separately. A change in velocity at
        // release is legal. A position step persists at half the interval.
        const dt = Math.min(CLOCK, (direction < 0 ? time : end - time) / 2) * direction;
        const near = center(time + dt);
        if (AutoMovieCoreVector3.distance(at, near) <= AutoMovieCoreFilmTolerance.JUMP) continue;
        const half = center(time + dt / 2);
        assert(AutoMovieCoreVector3.distance(at, half) <= AutoMovieCoreFilmTolerance.JUMP,
          `handball jumps at ${time} s`);
      }
    }
  }
}

/** Each caught possession requires both hands at once, including between actions. */
export function checkPossession(
  hold: IAutoMovieMotionHumanBallPlayHold,
  end: number,
  cues: readonly number[],
  read: (time: number, sides: readonly AutoMovieHumanSide[]) => Hands,
): void {
  const sides: AutoMovieHumanSide[] = hold.caught ? ["left", "right"] : ["right"];
  const first: Hands = {};
  const until = Math.min(end, hold.end);
  assert(until > hold.start, `${hold.subject} has no displayed possession`);
  for (const time of contactTimes(hold.start, until, cues)) {
    const hands = read(time, sides);
    for (const side of sides) {
      const hand = hands[side];
      const label = `${hold.subject} ${side} hand at ${time} s`;
      assert(hand && hand.gap <= AutoMovieCoreFilmTolerance.SITE, `${label} misses ball by ${hand?.gap} m`);
      assert(hand.gap >= -AutoMovieCoreFilmTolerance.RIGID, `${label} penetrates ball by ${-hand.gap} m`);
      const start = (first[side] ??= hand);
      const slip = AutoMovieCoreVector3.distance(start.local, hand.local);
      assert(slip <= AutoMovieCoreFilmTolerance.SLIP, `${label} slips ${slip} m on ball`);
    }
  }
}
