import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBallPlayHold,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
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
export function checkBallYard({ composition, performance, baked, compiler }: checkSceneTakes.IPlayed): void {
  const object = composition.objects?.find(({ subject }) => subject === "handball");
  assert(object, "missing handball");
  const { frame, aperture } = SceneArchetype.model(object).affordance("grip");
  assert(aperture !== undefined && aperture > 0, "handball has no diameter");
  const grip = { position: frame.translation, rotation: frame.rotation };
  const decoded = prepareContactTrack(baked);
  const holds = ballHolds(performance, "handball");
  const flights = ballFlights(performance, "handball", holds);
  const sources = [
    { name: "performance", prop: readPerformance.prop(performance, "handball") },
    { name: "decoded", prop: decoded.prop("handball") },
  ];
  const atGrip = (root: IAutoMovieRigidTransform) =>
    AutoMovieGeometryRigidTransform.prepareCompose(root)(grip);
  const end = performance.interval.end;
  for (const { name, prop } of sources)
    checkTransfers(holds, flights, end, (time) => {
      if (name === "decoded") decoded.seek(time);
      return atGrip(prop(time)).position;
    });
  const cheers = readPerformance.actions(performance, "ki", false).filter(({ program }) => program === "cheer");
  assert.equal(cheers.length, 1, "the kicker cheers once");
  const { start: cheer, end: cheered } = cheers[0]!.interval;
  for (const { name, prop } of sources)
    checkGrounded(flights[2]!.launch, cheer, cheered, aperture / 2, (time) => {
      if (name === "decoded") decoded.seek(time);
      return atGrip(prop(time)).position;
    }, name);
  for (const hold of holds) {
    const actions = readPerformance.actions(performance, hold.subject, false);
    const body = readPerformance.bodyOf(composition, hold.subject);
    const segments = readPerformance.colliderSegments(compiler, body, hold.subject);
    const skeleton = readPerformance.skeleton(compiler, body, hold.subject);
    const place = readPerformance.prepareColliderPlacement(compiler, body, hold.subject, segments);
    const demand = new Set(segments.map(({ bone }) => bone).filter((bone) => HAND.test(bone)));
    demand.add("rightHand");
    if (hold.caught) demand.add("leftHand");
    const probes = prepareGripProbes(segments.filter(({ bone }) => HAND.test(bone)));
    const cues = actions.flatMap((action) => [
      action.entry,
      action.interval.end,
      ...action.events.map(({ filmSecond }) => filmSecond),
    ]);
    for (const { name, prop } of sources) {
      const bones = name === "decoded"
        ? decoded.bones(hold.subject, skeleton.bones, demand)
        : readPerformance.bones(performance, hold.subject);
      checkPossession(hold, end, cues, aperture / 2, probes, (time, sides) => {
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

function ballHolds(
  performance: IAutoMoviePerformanceReader,
  prop: string,
): IAutoMovieMotionHumanBallPlayHold[] {
  const spans = performance.custody
    .filter((row) => row.prop === prop)
    .slice()
    .sort((a, b) => a.interval.start - b.interval.start);
  const grouped: IAutoMovieMotionHumanBallPlayHold[] = [];
  for (const span of spans) {
    const side: AutoMovieHumanSide =
      span.site.toLowerCase().includes("left") || span.bone?.startsWith("left") ? "left" : "right";
    const last = grouped.at(-1);
    if (last !== undefined && last.subject === span.carrier && span.interval.start <= last.end + CLOCK) {
      if (!last.hands.includes(side)) last.hands.push(side);
      last.start = Math.min(last.start, span.interval.start);
      last.end = Math.max(last.end, span.interval.end);
      continue;
    }
    const action = performance.actions.find(
      (candidate) =>
        candidate.performer === span.carrier &&
        candidate.interval.start <= span.interval.start + CLOCK &&
        candidate.interval.end >= span.interval.start - CLOCK,
    );
    grouped.push({
      kind: "hold",
      subject: span.carrier,
      hands: [side],
      start: span.interval.start,
      end: span.interval.end,
      caught: action?.program === "catchBall",
    });
  }
  return grouped;
}

function ballFlights(
  performance: IAutoMoviePerformanceReader,
  prop: string,
  holds: readonly IAutoMovieMotionHumanBallPlayHold[],
): IFlight[] {
  const releases = performance.interactions
    .filter((event) => event.kind === "release" && event.object === prop)
    .slice()
    .sort((a, b) => a.filmSecond - b.filmSecond);
  return releases.map((release) => {
    const nextHold = holds.find((hold) => hold.start >= release.filmSecond - CLOCK && hold.subject !== release.actor);
    return {
      subject: release.actor ?? "",
      launch: release.filmSecond,
      capturedAt: nextHold?.start,
    };
  });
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
    assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${source} handball floats ${gap} m over the yard at ${time} s`);
    assert(gap >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, `${source} handball sinks ${-gap} m into the yard at ${time} s`);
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
        if (AutoMovieGeometryVector3.distance(at, near) <= AutoMovieGeometryFilmToleranceOperations.FILM_JUMP) continue;
        const half = center(time + dt / 2);
        assert(AutoMovieGeometryVector3.distance(at, half) <= AutoMovieGeometryFilmToleranceOperations.FILM_JUMP,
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
          if (time === hold.start && distance <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE) {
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
      assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${label} misses ball by ${gap} m`);
      assert(gap >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, `${label} penetrates ball by ${-gap} m`);
      const slip = AutoMovieGeometryVector3.distance(start.local.position, local.position);
      assert(slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP, `${label} slips ${slip} m on ball`);
      if (time === hold.start) continue;
      for (const contact of start.contacts) {
        const segment = hand.segments[contact.index]!;
        const point = AutoMovieGeometryRigidTransform.preparePoint(segment.pose)(contact.finger);
        const displacement = AutoMovieGeometryVector3.distance(contact.ball, inBall(point));
        assert(displacement <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          `${label} ${segment.bone} slips ${displacement} m on ball surface`);
        assert(AutoMovieGeometryVector3.distance(point, ball.position) - radius <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `${label} ${segment.bone} lost contact`);
      }
      const turn = AutoMovieGeometryQuaternion.angle(start.local.rotation, local.rotation) /
        AutoMovieGeometryQuaternion.DEG2RAD;
      assert(turn <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE, `${label} turns ${turn} degrees on ball`);
    }
  }
}
