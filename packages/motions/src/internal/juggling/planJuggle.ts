import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanJuggle,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IJuggleTimingTiming } from "./IJuggleTimingTiming";
import { juggleTiming } from "./juggleTiming";
import { JUGGLE_DWELL } from "./JUGGLE_DWELL";
import { JUGGLE_VACANCY } from "./JUGGLE_VACANCY";
import { prepareHumanBall } from "../../ballStrike/internal/prepareHumanBall";
import { jugglePoint } from "./jugglePoint";
import { JUGGLE_INSIDE } from "./JUGGLE_INSIDE";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanElbowPlace } from "../../compose/internal/prepareHumanElbowPlace";
import { JUGGLE_SCOOP } from "./JUGGLE_SCOOP";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { motionClock } from "../phase-clock/motionClock";

/**
 * Plan a juggle.
 * Parameter context: The action's context.
 * Returns: The plan with its launches.
 * When a cascade's count is even, a shower's is not
 * two, the height leaves no vacancy for the catch, or the throw count is
 * not a positive whole number.
 */
export function planJuggle(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJuggle.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanJuggle.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const n: number = p.balls.length;
  if (p.pattern === "cascade" ? n % 2 === 0 || n < 3 : n !== 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "balls",
      value: n,
      feasible: {
        kind: "alternatives",
        values: p.pattern === "cascade" ? ["3", "5", "7"] : ["2"],
      },
      reason:
        p.pattern === "cascade"
          ? `a cascade juggles an odd number of balls, not ${n}`
          : `a shower here juggles two balls, not ${n}`,
      fix:
        p.pattern === "cascade"
          ? "juggle three or five balls"
          : "juggle two balls",
    });
  const g: number = AutoMovieEngineGravity.STANDARD;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const height: number = p.height ?? 0.6;
  AutoMovieMotionHumanRefusal.Bound.above("height", height, 0, "m");
  const timing: IJuggleTimingTiming = juggleTiming({
    pattern: p.pattern,
    balls: n,
    height,
    ratio: JUGGLE_DWELL,
    vacancy: JUGGLE_VACANCY,
  });
  const flight: number = timing.flight;
  const dwell: number = timing.dwell;
  const vacancy: number = timing.vacancy;
  if (vacancy < JUGGLE_VACANCY) {
    const least: number = timing.least;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "height",
      value: height,
      feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
      reason: `a ${height} m throw leaves the hand ${(vacancy * 1000).toFixed(0)} ms to reach its catch, less than ${JUGGLE_VACANCY * 1000} ms`,
      fix: `throw at least ${least.toFixed(2)} m high`,
    });
  }
  const throws: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "throws",
    p.throws ?? 3 * n,
  );

  // The schedule: throw j from hand j % 2 (right first) every half cycle.
  const radius: number = prepareHumanBall(
    context,
    p.balls[0]!,
    "ball",
  )(context.offset).radius;
  const root: IAutoMovieVector3 = { ...entry.root, y: 0 };
  const yaw: number = entry.yaw;
  const half: number = (dwell + vacancy) / 2;
  function slots(
    side: AutoMovieHumanSide,
  ): Record<IEvent["kind"], IAutoMovieVector3> {
    return {
      rest: jugglePoint(body, root, yaw, side, 0),
      throw: jugglePoint(body, root, yaw, side, -JUGGLE_INSIDE),
      catch: jugglePoint(body, root, yaw, side, JUGGLE_INSIDE),
    };
  }
  const points = { left: slots("left"), right: slots("right") };
  const held: Record<AutoMovieHumanSide, IHeld[]> = { left: [], right: [] };
  const launches: IAutoMovieMotionPropLaunch[] = [];
  const instants: IAutoMovieMotionClockInstant[] = [];
  const dropped: string[] = [];
  // Each ball's holder and from when it is held: at the start, one in each
  // hand and any third on the first.
  const queue: Record<AutoMovieHumanSide, IHeldBall[]> = {
    right: p.balls
      .filter((_: string, i: number): boolean => i % 2 === 0)
      .map((ball: string): IHeldBall => ({ ball, start: 0 })),
    left: p.balls
      .filter((_: string, i: number): boolean => i % 2 === 1)
      .map((ball: string): IHeldBall => ({ ball, start: 0 })),
  };
  let last: number = 0;
  for (let j: number = 0; j < throws; j++) {
    const from: AutoMovieHumanSide =
      p.pattern === "shower"
        ? j % 2 === 0
          ? "right"
          : "left"
        : j % 2 === 0
          ? "right"
          : "left";
    const to: AutoMovieHumanSide = from === "right" ? "left" : "right";
    const t: number = 0.3 + j * half;
    const taken: IHeldBall | undefined = queue[from].shift();
    if (taken === undefined) continue;
    const which: string = taken.ball;
    const air: number =
      p.pattern === "shower" && from === "left" ? flight / 3 : flight;
    const caught: number = t + air;
    const point0: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      points[from].throw,
      {
        x: 0,
        y: radius,
        z: 0,
      },
    );
    const point1: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      points[to].catch,
      {
        x: 0,
        y: radius,
        z: 0,
      },
    );
    held[from].push({ ball: which, start: taken.start, end: t });
    launches.push({
      prop: which,
      time: t,
      point: AutoMovieEngineVector3.subtract(point0, {
        x: 0,
        y: radius,
        z: 0,
      }),
      velocity: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(point1, point0),
          {
            x: 0,
            y: 0.5 * g * air * air,
            z: 0,
          },
        ),
        1 / air,
      ),
      aim: { point: point1, duration: air },
      sphere: { centre: { x: 0, y: radius, z: 0 }, radius },
    });
    instants.push({ name: `throw${j + 1}`, time: t });
    if ((p.drops ?? []).includes(j + 1)) {
      if (!dropped.includes(which)) dropped.push(which);
      last = Math.max(last, t);
      continue;
    }
    instants.push({ name: `catch${j + 1}`, time: caught });
    queue[to].push({ ball: which, start: caught });
    last = Math.max(last, caught);
  }
  // Balls still held at the end stay in their hands.
  const end: number = last + 0.6;
  for (const side of ["left", "right"] as const)
    for (const { ball, start } of queue[side])
      held[side].push({ ball, start, end });
  instants.push({ name: "relax", time: last });

  // Each hand: at its throw point when throwing, its catch point when
  // catching, scooping between, out to the catch in the vacancy.
  function prepareArm(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPrimitive {
    const events: readonly IEvent[] = held[side]
      .flatMap((h: IHeld): IEvent[] => [
        { time: h.start, kind: "catch" },
        { time: h.end, kind: "throw" },
      ])
      .filter((e: IEvent): boolean => e.time > 0 && e.time < end)
      .sort((a: IEvent, b: IEvent): number => a.time - b.time);
    const opening: IEvent = { time: 0, kind: "rest" };
    const closing: IEvent = { time: end, kind: "rest" };
    const spots = points[side];
    const channel = side === "left" ? "leftArm" : "rightArm";
    // The palm cups up under the ball, with the fingers ahead.
    const rotation = HumanHand.prepareRotation(side)({
      fingers: humanFrameForward(yaw),
      palm: { x: 0, y: 1, z: 0 },
    });
    // Keep the elbow out and below the hand as the palm rotates.
    const pole: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })({ x: side === "left" ? 1 : -1, y: -1, z: -1 });
    const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
      prepareHumanArmTargetGoal(body, side);
    const placeOf: ReturnType<typeof prepareHumanElbowPlace> =
      prepareHumanElbowPlace(body, side);
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        events.length,
        (index: number): number => events[index]!.time,
      );
    const keys: readonly IEvent[] = [opening, ...events, closing];
    const spans = keys.slice(0, -1).map((before, index) => {
      const after: IEvent = keys[index + 1]!;
      return {
        start: before.time,
        duration: Math.max(1e-9, after.time - before.time),
        point: AutoMovieEngineVector3.prepareLerp(
          spots[before.kind],
          spots[after.kind],
        ),
        scoops: before.kind === "catch" && after.kind === "throw",
      };
    });
    const bend: IAutoMovieVector3 = AutoMovieEngineVector3.scale(pole, 0.3);
    function elbowPole(): IAutoMovieVector3 {
      return pole;
    }
    function palm(t: number): IAutoMovieMotionHumanArmTarget.ITarget {
      // The strict upper bound keeps the last event in stable order at a tie.
      const span = spans[firstAfter(t)]!;
      const u: number = share(
        Math.max(0, Math.min(1, (t - span.start) / span.duration)),
      );
      const point: IAutoMovieVector3 = span.point(u);
      const dip: number = span.scoops ? JUGGLE_SCOOP * Math.sin(Math.PI * u) : 0;
      const at: IAutoMovieVector3 = {
        ...point,
        y: point.y - dip,
      };
      return {
        surface: "palm",
        shape: "relaxed",
        point: at,
        rotation: { ...rotation },
        bend: AutoMovieEngineVector3.add(at, bend),
      };
    }
    return {
      channels: [channel],
      reads: ["root", "trunk"],
      start: 0,
      end: end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        limbs: {
          ...posture.limbs,
          [channel]: placeOf(posture, goalOf(palm(t)), elbowPole),
        },
      }),
    };
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...humanBasePlants(),
    ...(["left", "right"] as const).flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] =>
        held[side]
          .filter((h: IHeld): boolean => h.end > h.start)
          .map(
            (h: IHeld): IAutoMovieMotionHumanContactWindow => ({
              part: side === "left" ? "leftHand" : "rightHand",
              kind: "grip",
              start: h.start / end,
              end: h.end / end,
              support: { kind: "prop", subject: h.ball },
            }),
          ),
    ),
  ];
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(end, entry, contacts),
    clock: motionClock(end, instants),
    primitives: [prepareArm("left"), prepareArm("right")],
  });
  return { ...composed, launches };
}

/**
 * One ball held in a hand.
 */
interface IHeld {
  /*
   * The ball's scene id.
   */
  ball: string;

  /*
   * From when, action seconds.
   */
  start: number;

  /*
   * Until when.
   */
  end: number;
}

/**
 * What a hand does at an event: catch, throw, or rest at its home point.
 */
type Moment = "catch" | "throw" | "rest";

/**
 * A hand's catch or throw.
 */
interface IEvent {
  /*
   * When, action seconds.
   */
  time: number;

  /*
   * What happens.
   */
  kind: Moment;
}

/**
 * A ball in a hand and the second it is held from.
 */
interface IHeldBall {
  ball: string;
  start: number;
}
