import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBallPlayHold,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import assert from "node:assert/strict";

import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareContactTrack } from "./prepareContactTrack";

interface IFlight {
  subject: string;
  launch: number;
  capturedAt: number | undefined;
}

interface IHand {
  wrist: IAutoMovieRigidTransform;
  segments: readonly IAutoMovieMotionHumanColliders.IPlaced[];
}

interface IGrip {
  local: IAutoMovieRigidTransform;
  contacts: {
    index: number;
    finger: IAutoMovieVector3;
    ball: IAutoMovieVector3;
  }[];
}

interface IPossession {
  ball: IAutoMovieRigidTransform;
  hands: Partial<Record<AutoMovieHumanSide, IHand>>;
}

const HAND = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/;

/** The film clock precision used for coincident grip and launch events, seconds. */
const CLOCK: number = 1e-9;

/** Read the two catches on the displayed ball, each carry, and the ball left lying for the cheer. */
export function checkBallYard({ composition, performance, baked }: checkSceneTakes.IPlayed): void {
  const object = composition.objects?.find(({ subject }) => subject === "handball");
  assert(object, "missing handball");
  const { frame, aperture } = SceneArchetype.model(object).affordance("grip");
  assert(aperture !== undefined && aperture > 0, "handball has no diameter");
  const grip = { position: frame.translation, rotation: frame.rotation };
  const decoded = prepareContactTrack(baked);
  const holds = performance.play("handball").events.filter((event) => event.kind === "hold");
  const flights = performance.flights("handball").map(({ source, launch, capturedAt }) =>
    ({ subject: source.subject, launch, capturedAt }));
  const sources = [
    { name: "performance", prop: performance.prop("handball") },
    { name: "decoded", prop: decoded.prop("handball") },
  ];
  const atGrip = (root: IAutoMovieRigidTransform) =>
    AutoMovieGeometryRigidTransform.prepareCompose(root)(grip);
  for (const { name, prop } of sources)
    checkTransfers(holds, flights, performance.end, (time) => {
      if (name === "decoded") decoded.seek(time);
      return atGrip(prop(time)).position;
    });
  const cheers = performance.segments("ki").filter(({ name }) => name === "gestureCheer");
  assert.equal(cheers.length, 1, "the kicker cheers once");
  const { offset: cheer, end: cheered } = cheers[0]!;
  for (const { name, prop } of sources)
    checkGrounded(flights[2]!.launch, cheer, cheered, aperture / 2, (time) => {
      if (name === "decoded") decoded.seek(time);
      return atGrip(prop(time)).position;
    }, name);
  for (const hold of holds) {
    const segments = performance.segments(hold.subject);
    const body = segments[0]!.context.body;
    const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
    const demand = new Set(body.colliders.bones.filter((bone) => HAND.test(bone)));
    demand.add("rightHand");
    if (hold.caught) demand.add("leftHand");
    const probes = prepareGripProbes(body.colliders.segments.filter(({ bone }) => HAND.test(bone)));
    const cues = segments.flatMap(({ entryTime, end, offset, motion }) =>
      [entryTime, end, ...motion.events.map(({ time }) => offset + time)]);
    for (const { name, prop } of sources) {
      const bones = name === "decoded"
        ? decoded.bones(hold.subject, body.skeleton.bones, demand)
        : performance.bones(hold.subject);
      checkPossession(hold, performance.end, cues, aperture / 2, probes, (time, sides) => {
        const pose = bones(time);
        const placed = place(pose);
        const hands: IPossession["hands"] = {};
        for (const side of sides) {
          const wrist = pose[AutoMovieGeometryBoneIndex[`${side}Hand`]]!;
          hands[side] = {
            wrist: { position: wrist.worldPosition, rotation: wrist.worldRotation },
            segments: placed.filter(({ bone }) => bone.startsWith(side) && HAND.test(bone)),
          };
        }
        return { ball: atGrip(prop(time)), hands };
      }, name);
    }
  }
}

export function prepareGripProbes(
  segments: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
) {
  const probes = new Map<IAutoMoviePhysicalShape, {
    distance: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance>;
    nearest: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeNearest>;
  }>();
  for (const segment of segments)
    for (const shape of segment.shapes)
      if (!probes.has(shape))
        probes.set(shape, {
          distance: AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape),
          nearest: AutoMovieGeometryPhysics.preparePhysicalShapeNearest(shape),
        });
  return probes;
}

/** The ball lies on the level yard through a cheer that follows its release. */
export function checkGrounded(
  launch: number,
  start: number,
  end: number,
  radius: number,
  center: (time: number) => IAutoMovieVector3,
  source: string,
): void {
  assert(launch < start && start < end, `${source} handball is not let go before the cheer`);
  for (const time of contactTimes(start, end, [])) {
    const gap = center(time).y - radius;
    assert(gap <= AutoMovieCoreFilmTolerance.SITE, `${source} handball floats ${gap} m over the yard at ${time} s`);
    assert(gap >= -AutoMovieCoreFilmTolerance.RIGID, `${source} handball sinks ${-gap} m into the yard at ${time} s`);
  }
}

/**
 * The two authored throws last half a second and six tenths of a second. The
 * kicker then lets the ball go, and nobody takes it again.
 */
export function checkTransfers(
  holds: readonly IAutoMovieMotionHumanBallPlayHold[],
  flights: readonly IFlight[],
  end: number,
  center: (time: number) => IAutoMovieVector3,
): void {
  assert.deepEqual(holds.map(({ subject }) => subject), ["th", "ca", "ki"], "handball custody");
  assert.deepEqual(flights.map(({ subject }) => subject), ["th", "ca", "ki"], "handball launches");
  assert(!holds[0]!.caught, "handball pickup");
  assert(flights[2]!.capturedAt === undefined, "the handball the kicker let go is taken again");
  for (const [index, duration] of [0.5, 0.6, undefined].entries()) {
    const { launch, capturedAt } = flights[index]!;
    const events = [launch];
    assert(Math.abs(launch - holds[index]!.end) <= CLOCK, "handball released outside its hold");
    if (duration !== undefined) {
      const receiver = holds[index + 1]!;
      assert(capturedAt !== undefined && receiver.caught, `${receiver.subject} missed the catch`);
      assert(Math.abs(capturedAt - launch - duration) <= CLOCK, "handball interception time");
      assert(Math.abs(receiver.start - capturedAt) <= CLOCK, "handball custody starts off the catch");
      events.push(capturedAt);
    }
    for (const time of events) {
      const at = center(time);
      for (const direction of [-1, 1]) {
        // Check both one-sided limits separately. A change in velocity at
        // release is legal. A position step persists at half the interval.
        const dt = Math.min(CLOCK, (direction < 0 ? time : end - time) / 2) * direction;
        const near = center(time + dt);
        if (AutoMovieGeometryVector3.distance(at, near) <= AutoMovieCoreFilmTolerance.JUMP) continue;
        const half = center(time + dt / 2);
        assert(AutoMovieGeometryVector3.distance(at, half) <= AutoMovieCoreFilmTolerance.JUMP,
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
  radius: number,
  probes: ReturnType<typeof prepareGripProbes>,
  read: (time: number, sides: readonly AutoMovieHumanSide[]) => IPossession,
  source: string,
): void {
  const sides: AutoMovieHumanSide[] = hold.caught ? ["left", "right"] : ["right"];
  const first: Partial<Record<AutoMovieHumanSide, IGrip>> = {};
  const until = Math.min(end, hold.end);
  assert(until > hold.start, `${hold.subject} has no displayed possession`);
  for (const time of contactTimes(hold.start, until, cues)) {
    const { ball, hands } = read(time, sides);
    const inBall = AutoMovieGeometryRigidTransform.prepareLocalPoint(ball);
    for (const side of sides) {
      const hand = hands[side];
      const label = `${source} ${hold.subject} ${side} hand at ${time} s`;
      assert(hand, `${label} missing`);
      const local = AutoMovieGeometryRigidTransform.prepareRelative(hand.wrist)(ball);
      const start = (first[side] ??= { local, contacts: [] });
      let gap = Infinity;
      for (const [index, { pose, shapes }] of hand.segments.entries())
        for (const shape of shapes) {
          const probe = probes.get(shape)!;
          const distance = probe.distance(pose)(ball.position, ball.position) - radius;
          gap = Math.min(gap, distance);
          if (time === hold.start && distance <= AutoMovieCoreFilmTolerance.SITE) {
            const { point } = probe.nearest(pose, ball.position, ball.position);
            // Capture the same material point in both frames. The initial
            // offset from the sphere stays in the ball frame as it turns.
            start.contacts.push({
              index,
              finger: AutoMovieGeometryRigidTransform.prepareLocalPoint(pose)(point),
              ball: inBall(point),
            });
          }
        }
      assert(gap <= AutoMovieCoreFilmTolerance.SITE, `${label} misses ball by ${gap} m`);
      assert(gap >= -AutoMovieCoreFilmTolerance.RIGID, `${label} penetrates ball by ${-gap} m`);
      const slip = AutoMovieGeometryVector3.distance(start.local.position, local.position);
      assert(slip <= AutoMovieCoreFilmTolerance.SLIP, `${label} slips ${slip} m on ball`);
      if (time === hold.start) continue;
      for (const contact of start.contacts) {
        const segment = hand.segments[contact.index]!;
        const point = AutoMovieGeometryRigidTransform.preparePoint(segment.pose)(contact.finger);
        const displacement = AutoMovieGeometryVector3.distance(contact.ball, inBall(point));
        assert(displacement <= AutoMovieCoreFilmTolerance.SLIP,
          `${label} ${segment.bone} slips ${displacement} m on ball surface`);
        assert(AutoMovieGeometryVector3.distance(point, ball.position) - radius <= AutoMovieCoreFilmTolerance.SITE,
          `${label} ${segment.bone} lost contact`);
      }
      const turn = AutoMovieGeometryQuaternion.angle(start.local.rotation, local.rotation) /
        AutoMovieGeometryQuaternion.DEG2RAD;
      assert(turn <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE, `${label} turns ${turn} degrees on ball`);
    }
  }
}
