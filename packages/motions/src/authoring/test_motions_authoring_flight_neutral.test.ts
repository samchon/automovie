import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * Check the prepared clocks and root motion of the neutral flight commands.
 *
 * Scenarios:
 *
 * 1. A vertical tether joins ballistic drop to spring travel and refuses invalid anchors.
 * 2. A standing push leaves at the requested rate and joins the free arc.
 * 3. A downward entry absorbs impact and plants both feet at the floor cue.
 * 4. A seat leap inherits carrier velocity and lands on the measured clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the cue or contact that each neutral flight command owns.
 * @evidence contracts/development/testing.md#behavioral-verification Public Flight and Authoring entries measure and prepare the displayed courses.
 * @evidence contracts/development/testing.md#independent-expectations Spring energy, gravity, the supplied release rate and carrier travel bound the displayed samples.
 */
export async function test_motions_authoring_flight_neutral(): Promise<void> {
  await checkTether();
  await checkTakeoff();
  await checkLanding();
  await checkLeap();
}

/**
 * Pins the virtual cord's delayed release, analytic peak and unused contact channel.
 *
 * Scenarios:
 * 1. Combine a ballistic drop and the undamped oscillator at the named cue.
 * 2. Replay before and after the lowest point in either order.
 * 3. Refuse an anchor off the vertical axis and a path through the scene floor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture uses a vertical world anchor on a delayed clock.
 * @evidence contracts/development/testing.md#behavioral-verification Both measurement and playback enter through Flight.
 * @evidence contracts/development/testing.md#independent-expectations Spring energy fixes the peak and standard gravity fixes the slack interval.
 */
async function checkTether(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x: 1, y: 3, z: 2 }, offset: 15 },
  );
  const origin: IAutoMovieVector3 = context.entry.pose.root!.translation;
  const slack: number = 0.3;
  const length: number = 1;
  const omega: number = 7;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const anchor: IAutoMovieVector3 = { ...origin, y: origin.y + length - slack };
  const props: IAutoMovieMotionHumanFlight.IMeasureTether = {
    anchor: world(anchor),
    length,
    stiffness: body.massModel.mass * omega ** 2,
    damping: 0,
  };
  const measure: IAutoMovieMotionHumanFlight.ITetherMeasure = AutoMovieMotionHumanFlight.measureTether(
    context,
    props,
  );
  if (!measure.success) throw new Error(measure.reason);
  const taut: number = Math.sqrt(2 * slack / g);
  const equilibrium: number = g / omega ** 2;
  const extension: number = equilibrium + Math.hypot(equilibrium, g * taut / omega);
  const turn: number = Math.atan2(g * taut, -omega * equilibrium) / omega;
  TestValidator.predicate(
    "the measured capture and turning point agree with free fall and energy",
    nclose(measure.taut, taut, 1e-12) && nclose(measure.lowest, taut + turn, 1e-12) && nclose(measure.drop, length + extension, 1e-12),
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.4, fixed: true, event: false },
      { name: "cord", length: 2, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.tether(
    context,
    { ...props, phases, start: "cord", end: "end" },
  );
  const read: ReturnType<typeof prepareRead> = prepareRead(
    context,
    phases,
    part,
  );
  const start: number = phases.time("cord");
  const first: IAutoMovieMotionHumanPosture = read(start + taut / 2);
  const peak: IAutoMovieMotionHumanPosture = read(start + measure.lowest);
  const rebound: IAutoMovieMotionHumanPosture = read(
    start + measure.lowest + 0.1,
  );
  TestValidator.predicate("the same root passes from slack to stretch and rebounds",
    nclose(first.root.y, origin.y - slack / 4, 1e-10) &&
    nclose(peak.root.y, origin.y - slack - extension, 1e-10) && rebound.root.y > peak.root.y &&
    nclose(read(start + taut / 2).root.y, first.root.y, 1e-12));
  TestValidator.equals(
    "the flight publishes three cues and no supports",
    [
      part.events.map((event) => event.name),
      part.contacts.length,
      part.ends?.kind,
    ],
    [["taut", "lowest", "rebound"], 0, "airborne"],
  );
  const offAxis: IAutoMovieMotionHumanFlight.ITetherMeasure = AutoMovieMotionHumanFlight.measureTether(
    context,
    {
      ...props,
      anchor: world({ ...anchor, x: origin.x + 0.1 }),
    },
  );
  const below: IAutoMovieMotionHumanFlight.ITetherMeasure = AutoMovieMotionHumanFlight.measureTether(
    context,
    { ...props, stiffness: props.stiffness / 100 },
  );
  TestValidator.predicate(
    "both adjacent refusals identify the anchor",
    !offAxis.success && offAxis.axis === "anchor" && !below.success && below.axis === "anchor",
  );
}

/**
 * Pins the prepared push's phase and its shared clock with a ballistic successor.
 *
 * Scenarios:
 * 1. Enter still, crouch, roll onto the balls and leave at the requested rate.
 * 2. Start the arc on the push's displayed release without a root jump.
 * 3. Refuse a one-foot push.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The named cue and root samples describe the push and release.
 * @evidence contracts/development/testing.md#behavioral-verification The public Flight and Authoring operations prepare the two parts.
 * @evidence contracts/development/testing.md#independent-expectations The terminal derivative is the supplied vertical velocity and the pre-release contact is a pivot.
 */
async function checkTakeoff(): Promise<void> {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: 0.5, fixed: true, event: false },
      { name: "flight", length: 0.25, fixed: true, event: false },
    ],
  });
  const velocity: IAutoMovieVector3 = { ...ZERO, y: 0.8 };
  const props: IAutoMovieMotionHumanFlight.ITakeoff<"start" | "push" | "flight" | "end"> = {
    phases,
    start: "start",
    time: "flight",
    feet: "both",
    velocity,
    depth: 60,
    arms: false,
  };
  const push: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.takeoff(
    context,
    props,
  );
  const arc: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.arc(
    AutoMovieMotionHumanAuthoring.over(context, [push]),
    { phases, start: "flight", end: "end", velocity },
  );
  const read: ReturnType<typeof prepareRead> = prepareRead(
    context,
    phases,
    push,
    [arc],
  );
  const time: number = phases.time("flight");
  const dt: number = 0.0001;
  TestValidator.predicate(
    "the push crouches and the arc starts at its same terminal value and rate",
    read(time / 2).root.y < read(0).root.y && nclose((read(time).root.y - read(time - dt).root.y) / dt, velocity.y, 0.005),
  );
  TestValidator.equals(
    "only the floor plants and pivots precede takeoff",
    [push.events[0], push.contacts.map((contact) => contact.kind)],
    [{ name: "takeoff", time }, ["plant", "pivot", "plant", "pivot"]],
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.takeoff(context, { ...props, feet: "left" }),
  );
  TestValidator.equals(
    "single-foot branch has a typed refusal",
    refused?.axis,
    "feet",
  );
}

/**
 * Pins touchdown's incoming vertical rate and the neutral launch's named contact.
 *
 * Scenarios:
 * 1. Absorb a downward airborne entry before rising onto its two fixed feet.
 * 2. Launch a held shape under gravity and plant at the descending floor cue.
 * 3. Refuse staggered feet and a non-foot impact request.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The stationary shape isolates root compression and simultaneous contacts.
 * @evidence contracts/development/testing.md#behavioral-verification Land and impact are tested through their public operations.
 * @evidence contracts/development/testing.md#independent-expectations The incoming rate and free-flight gravity determine the observed join.
 */
async function checkLanding(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const speed: number = 0.8;
  const falling: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { base: { kind: "airborne" }, velocity: { ...ZERO, y: -speed } },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(falling, {
    phases: [{ name: "land", length: 1, fixed: true, event: false }],
  });
  const landed: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.land(
    falling,
    { phases, time: "start", end: "end", feet: "both" },
  );
  const fallRead: ReturnType<typeof prepareRead> = prepareRead(
    falling,
    phases,
    landed,
  );
  const dt: number = 0.0001;
  TestValidator.predicate(
    "landing keeps its incoming rate and stops on both supports",
    nclose((fallRead(dt).root.y - fallRead(0).root.y) / dt, -speed, 0.002) && landed.contacts.length === 2 && landed.ends?.kind === "standing",
  );

  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset: 7 },
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  const cue = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "before", length: 0.2, fixed: true, event: false },
      { name: "flight", length: (2 * speed) / g, fixed: true, event: false },
      { name: "land", length: 1, fixed: true, event: false },
    ],
  });
  const input: IAutoMovieMotionHumanFlight.IImpact<"start" | "before" | "flight" | "land" | "end"> = {
    phases: cue,
    launch: { type: "velocity", velocity: { ...ZERO, y: speed } },
    land: "feet",
    start: "flight",
    time: "land",
    end: "end",
  };
  const impact: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.impact(
    context,
    input,
  );
  const read: ReturnType<typeof prepareRead> = prepareRead(
    context,
    cue,
    impact,
  );
  const start: number = cue.time("flight");
  const touch: number = cue.time("land");
  TestValidator.predicate("apex and touchdown share one ballistic arc from the delayed launch",
    nclose(read(start + speed / g).root.y - read(start).root.y, speed ** 2 / (2 * g), 1e-10) &&
    nclose(read(touch).root.y, read(start).root.y, 1e-10) && impact.events[1]?.time === touch);
  const staggered = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.land(falling, {
      phases,
      time: "start",
      end: "end",
      feet: "leftFirst",
    }),
  );
  const back = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.impact(context, { ...input, land: "back" }),
  );
  TestValidator.equals(
    "the unavailable contact alternatives are refused",
    [staggered?.axis, back?.axis],
    ["feet", "land"],
  );
}

/**
 * Pins the moving seat's inherited velocity, touchdown clock and support check.
 *
 * Scenarios:
 * 1. Read the seat in film seconds and add the local push to its linear speed.
 * 2. Reuse the measured seconds for the touchdown on the action clock.
 * 3. Refuse the wrong seat and a mistimed touchdown.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The translating seat isolates film placement and inherited rate.
 * @evidence contracts/development/testing.md#behavioral-verification Flight measures and prepares the dismount with a synthetic prop reader.
 * @evidence contracts/development/testing.md#independent-expectations Constant carrier rate and the supplied push determine horizontal release and travel.
 */
async function checkLeap(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const offset: number = 9;
  const drift: number = 0.9;
  const fixture: IAutoMovieMotionHumanProp = {
    subject: "seat",
    frame: world({ ...ZERO, y: 0.5 }).transform,
    points: { seat: { point: ZERO, normal: { ...ZERO, y: 1 } } },
    motion: (t: number): IAutoMovieRigidTransform => world({ x: drift * (t - offset), y: 0.5, z: 0 }).transform,
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      at: { ...ZERO, y: 0.5 },
      offset,
      props: [fixture],
      base: { kind: "seated" },
      supports: [
        {
          part: "seat",
          kind: "seat",
          support: { kind: "prop", subject: "seat", point: "seat" },
        },
      ],
    },
  );
  const seat: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: "seat",
    site: "seat",
  };
  const push: IAutoMovieVector3 = { ...ZERO, x: 0.1 };
  const start: number = 0.2;
  const measured: IAutoMovieMotionHumanFlight.ILeapMeasure = AutoMovieMotionHumanFlight.measureLeap(
    context,
    { seat, push, time: start },
  );
  if (!measured.success) throw new Error(measured.reason);
  TestValidator.predicate(
    "release adds the push to the seat's rate",
    nclose(measured.velocity.x, 1, 1e-7) && nclose(measured.velocity.y, 0, 1e-7),
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "hold", length: start, fixed: true, event: false },
      { name: "leave", length: measured.duration, fixed: true, event: false },
      { name: "touch", length: 1, fixed: true, event: false },
    ],
  });
  const props: IAutoMovieMotionHumanFlight.ILeap<"start" | "hold" | "leave" | "touch" | "end"> = {
    phases,
    start: "leave",
    time: "touch",
    end: "end",
    seat,
    push,
  };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.leap(
    context,
    props,
  );
  const read: ReturnType<typeof prepareRead> = prepareRead(
    context,
    phases,
    part,
  );
  const origin: IAutoMovieVector3 = context.entry.pose.root!.translation;
  const mid: IAutoMovieMotionHumanPosture = read(start + measured.duration / 2);
  TestValidator.predicate("the displayed root inherits position and velocity on the placed clock",
    nclose(read(start / 2).root.x, origin.x + drift * start / 2, 1e-7) &&
    nclose(mid.root.x, origin.x + drift * start + measured.duration / 2, 1e-7) &&
    nclose(mid.root.y, origin.y - AutoMovieEngineGravity.STANDARD * measured.duration ** 2 / 8, 1e-7));
  TestValidator.equals(
    "the leap publishes the release and standing landing",
    part.events.map((event) => event.name),
    ["left", "touchdown", "stood"],
  );
  const other: IAutoMovieMotionHumanFlight.ILeapMeasure = AutoMovieMotionHumanFlight.measureLeap(
    context,
    { seat: { ...seat, site: "wrong" }, time: start },
  );
  const timing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.leap(context, { ...props, start: "hold" }),
  );
  TestValidator.predicate(
    "a wrong support and conflicting cue are refused",
    !other.success && other.axis === "seat" && timing?.axis === "time",
  );
}

function prepareRead<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  base: IAutoMovieMotionHumanPreparedPart,
  parts: readonly IAutoMovieMotionHumanPreparedPart[] = [],
): (t: number) => IAutoMovieMotionHumanPosture {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    context.body,
    AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts }),
  );
  return (t: number): IAutoMovieMotionHumanPosture => read(
    t,
    [],
    undefined,
    context.entry.posture,
  );
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}

