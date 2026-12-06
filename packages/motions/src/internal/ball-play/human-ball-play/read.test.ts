import { AutoMovieEngineAir } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
  IAutoMovieProjectile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { read } from "./read";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { standingPerformanceState } from "../../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const BALL: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: { position: { x: 0, y: 1, z: 0.4 }, rotation: IDENTITY.rotation },
  points: {},
};

/** One metre up, flying along +Z at 1 m/s without gravity. */
const PROJECTILE: IAutoMovieProjectile = {
  origin: { x: 0, y: 1, z: 0 },
  velocity: { x: 0, y: 0, z: 1 },
  gravity: { x: 0, y: 0, z: 0 },
};

const BOUNCE: IAutoMovieMotionHumanPropFlight.IContact = {
  struck: { kind: "ground" },
  point: { x: 0, y: 0, z: 2 },
  normal: { x: 0, y: 1, z: 0 },
  velocity: { x: 0, y: -1, z: 1 },
  offset: IDENTITY,
  outcome: "bounce",
};

/** The ball's flight from `launch` to `end`, thrown by `subject`. */
function flight(
  segment: IAutoMovieMotionHumanSegment,
  subject: string,
  launch: number,
  end: number,
): IAutoMovieMotionHumanPropFlight.IFlight {
  const at = AutoMovieEngineAir.prepareProjectile(PROJECTILE);
  return {
    prop: BALL.subject,
    launch,
    end,
    source: { ...segment, subject },
    published: { prop: BALL.subject, time: launch, point: PROJECTILE.origin, velocity: PROJECTILE.velocity },
    projectile: PROJECTILE,
    at,
    frame: (seconds: number): IAutoMovieRigidTransform => ({
      position: at(seconds - launch).position,
      rotation: IDENTITY.rotation,
    }),
  };
}

/** The ball's play once a standing performance holds these grips and flights. */
async function play(
  grips: IAutoMovieMotionHumanPerformanceState.IGrip[],
  flights: (segment: IAutoMovieMotionHumanSegment) => IAutoMovieMotionHumanPropFlight.IFlight[] = () => [],
): Promise<IAutoMovieMotionHumanBallPlay.IEvent[]> {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState([BALL]);
  const segment: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const placed: IHumanPerformanceState = {
    ...state,
    props: [{ ...state.props[0]!, grips, flights: () => flights(segment) }],
  };
  return read(placed, BALL.subject).events;
}

test("joins a caught two-hand reception across adjoining grips until the next launch", async () => {
  const caught: IAutoMovieMotionPropHold.ICapture = {
    launch: { prop: BALL.subject, time: 1, point: PROJECTILE.origin, velocity: PROJECTILE.velocity },
    matches: (): boolean => true,
  };
  const events: IAutoMovieMotionHumanBallPlay.IEvent[] = await play(
    [
      { subject: "receiver", side: "right", start: 1.4, end: 2, caught },
      { subject: "receiver", side: "left", start: 1.4, end: 2, caught },
      { subject: "receiver", side: "right", start: 2, end: 3 },
      { subject: "receiver", side: "left", start: 2, end: 3 },
    ],
    (segment) => [flight(segment, "passer", 1, 1.4), flight(segment, "receiver", 3, 4)],
  );
  const [pass, possession, shot] = events;
  assert.equal(events.length, 3);
  assert.ok(pass?.kind === "launch" && pass.subject === "passer" && pass.time === 1);
  assert.ok(shot?.kind === "launch" && shot.subject === "receiver" && shot.time === 3);
  assert.deepEqual(possession, {
    kind: "hold",
    subject: "receiver",
    hands: ["left", "right"],
    start: 1.4,
    end: 3,
    caught: true,
  });
});

test("ends a possession at a launch however the next grip overlaps it", async () => {
  // A dribble: the hand's windows overlap, but the ball left it at 0.4 s.
  const grips = (): IAutoMovieMotionHumanPerformanceState.IGrip[] => [
    { subject: "a", side: "right", start: 0, end: 0.6 },
    { subject: "a", side: "right", start: 0.5, end: 1.2 },
  ];
  assert.deepEqual(await play(grips()), [
    { kind: "hold", subject: "a", hands: ["right"], start: 0, end: 1.2, caught: false },
  ]);
  const dribbled: IAutoMovieMotionHumanBallPlay.IEvent[] = await play(grips(), (segment) => [
    flight(segment, "a", 0.4, 0.5),
  ]);
  assert.deepEqual(
    dribbled.map((event) => (event.kind === "hold" ? [event.start, event.end] : [event.kind, event.time])),
    [
      [0, 0.6],
      ["launch", 0.4],
      [0.5, 1.2],
    ],
  );
});

test("opens a new possession for another performer and ignores grips that are not a hand's custody", async () => {
  const events: IAutoMovieMotionHumanBallPlay.IEvent[] = await play([
    { subject: "b", side: "right", start: 0.5, end: 2 },
    { subject: "a", side: "left", start: 0.2, end: 2, bone: "leftUpperArm" },
    { subject: "b", side: "left", start: 0.6, end: 3, mount: { prop: "hoop", point: "rim" } },
    { subject: "a", side: "right", start: 0, end: 1 },
  ]);
  assert.deepEqual(events, [
    { kind: "hold", subject: "a", hands: ["right"], start: 0, end: 1, caught: false },
    { kind: "hold", subject: "b", hands: ["right"], start: 0.5, end: 2, caught: false },
  ]);
});

test("times a flight's contact at its end and a continuation leg's from its launch", async () => {
  const events: IAutoMovieMotionHumanBallPlay.IEvent[] = await play([], (segment) => [
    {
      ...flight(segment, "a", 1, 1.5),
      contact: BOUNCE,
      legs: [
        {
          start: 0.5,
          segment: { kind: "rest", start: 0.5, position: BOUNCE.point },
          at: AutoMovieEngineAir.prepareProjectile(PROJECTILE),
          end: 0.75,
          contact: { ...BOUNCE, outcome: "roll" },
        },
      ],
    },
  ]);
  assert.deepEqual(events.slice(1), [
    { kind: "contact", time: 1.5, struck: BOUNCE.struck, point: BOUNCE.point, outcome: "bounce" },
    { kind: "contact", time: 1.75, struck: BOUNCE.struck, point: BOUNCE.point, outcome: "roll" },
  ]);
  const [launch] = events;
  assert.ok(launch?.kind === "launch");
  assert.deepEqual(
    [launch.time, launch.subject, launch.point, launch.velocity],
    [1, "a", PROJECTILE.origin, PROJECTILE.velocity],
  );
});

test("plays nothing for a ball never held or launched", async () => {
  assert.deepEqual(await play([]), []);
});
