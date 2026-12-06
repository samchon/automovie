import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanTrace,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanTracePathTime } from "../internal/trace-timing/humanTracePathTime";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/** A pen-down stroke, a lift of 6 mm over its middle, and a pen-down stroke. */
const LIFTED: IAutoMovieVector3[] = [
  { x: 0.08, y: 0, z: 0 },
  { x: 0.04, y: 0, z: 0 },
  { x: 0, y: 0.006, z: 0 },
  { x: -0.04, y: 0, z: 0 },
  { x: -0.08, y: 0, z: 0 },
];

/** The hand's rate limits the path is timed under (the defaults' values). */
const LIMIT = { velocity: 1.5, acceleration: 16.1 } as const;

/**
 * A path with a pen lift rests at every pen transition, so each pen-down
 * stretch stays on its surface and the lift never carries the hand through
 * it; the surface stretches are the timing's pieces whose points all lie on
 * the surface.
 *
 * Scenarios, on a standing performer facing +Z and a level frame ahead of the
 * right shoulder at chest height, with two pen-down strokes 4 cm long either
 * side of a 6 mm lift:
 *
 * 1. Over a 1 s window, the displayed index fingertip never falls below the
 *    surface by more than the `contact.touch` micrometre at the 401 sampled
 *    instants through the end of the stroke. The two pen-down spans stay
 *    seated, including both sides of their joins to the lift.
 * 2. The timed path has two surface stretches, the first from the start and
 *    the last to the end, with the lift between them; the path's height is
 *    exactly 0 at every sampled second inside them and positive somewhere
 *    between them.
 * 3. A path with no lift is one surface stretch over its whole timing.
 * 4. The same path traced on a desk's top as a slab contact opens two `bear`
 *    windows of no load: the first from the window's opening to the first
 *    stretch's end, the second from the last stretch's start to the window's
 *    close, each stretch's seconds stretched uniformly over the window.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the surface bound, the stretches and the unlifted path.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates the composed trace and reads the displayed fingertip across the window. Checks the timed stretches, the displayed pen transitions and the desk's two contact windows.
 * @evidence contracts/development/testing.md#independent-expectations A curve through points of no height between rests has no height, so a pen-down stretch reads exactly 0; the surface is the frame's XZ plane, so the fingertip's height is its offset from the frame's origin along +Y.
 */
export async function test_motions_authoring_trace_surface(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "write", length: 1, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  const origin: IAutoMovieVector3 = {
    x: -0.15,
    y: 0.75 * body.measure.stature,
    z: 0.35,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const part = AutoMovieMotionHumanTrace.along(context, {
    phases,
    effector: { type: "hand", side: "right", surface: "indexTip" },
    path: { type: "polyline", points: LIFTED },
    frame,
    start: "write",
    end: "after",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [part],
  });
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hand = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  function tip(time: number): IAutoMovieVector3 {
    const pose = display(
      read(
        time,
        inputs.map((input) => input(time)),
        undefined,
        context.entry.posture,
      ),
    );
    return hand(pose).point;
  }
  const from: number = phases.time("write");
  const to: number = phases.time("after");
  // At the closing instant the trace no longer drives the fingertip.
  const lastSecond: number = to * (1 - Number.EPSILON);
  const timed = humanTracePathTime(LIFTED, LIMIT, 1e-6);
  const [first, last] = timed.surfaces;
  const actionTime = (seconds: number): number => from + (to - from) * (seconds / timed.end);
  const liftsAt: number = actionTime(first!.end);
  const landsAt: number = actionTime(last!.start);
  let lowest: number = Infinity;
  let seated: number = 0;
  let peak: number = 0;
  for (let k: number = 0; k <= 400; ++k) {
    const time: number = k === 400
      ? lastSecond
      : from + ((to - from) * k) / 400;
    const height: number = tip(time).y - origin.y;
    lowest = Math.min(lowest, height);
    if (time <= liftsAt || time >= landsAt) seated = Math.max(seated, Math.abs(height));
    else peak = Math.max(peak, height);
  }
  TestValidator.predicate(
    `a lifted path never dips below the surface: lowest ${(lowest * 1000).toFixed(4)} mm`,
    lowest >= -1e-6,
  );

  const joins: number[] = [liftsAt, landsAt].flatMap((time: number): number[] =>
    [time - 1e-6, time, time + 1e-6],
  );
  for (const time of joins) seated = Math.max(seated, Math.abs(tip(time).y - origin.y));
  TestValidator.predicate(
    `both pen-down spans and their joins stay seated (worst gap ${(seated * 1000).toFixed(4)} mm)`,
    seated <= 1e-6,
  );
  TestValidator.predicate(
    "the displayed lift reaches its 6 mm waypoint",
    peak >= 0.006 - 1e-4,
  );

  const inside = (seconds: number): boolean =>
    timed.surfaces.some((s) => s.start <= seconds && seconds <= s.end);
  let flat: boolean = true;
  let lifted: number = 0;
  for (let k: number = 0; k <= 400; ++k) {
    const seconds: number = (timed.end * k) / 400;
    const y: number = timed.at(seconds).y;
    if (inside(seconds)) flat &&= y === 0;
    else lifted = Math.max(lifted, y);
  }
  TestValidator.predicate(
    "two surface stretches at the ends, flat inside, the lift between them",
    timed.surfaces.length === 2 &&
      first!.start === 0 &&
      last!.end === timed.end &&
      first!.end < last!.start &&
      flat &&
      lifted > 0,
  );

  const level = humanTracePathTime(
    LIFTED.map((p) => ({ ...p, y: 0 })),
    LIMIT,
    1e-6,
  );
  TestValidator.predicate(
    "a path with no lift is one surface stretch",
    level.surfaces.length === 1 &&
      level.surfaces[0]!.start === 0 &&
      level.surfaces[0]!.end === level.end,
  );

  // The same path on a desk's top, held as a slab: one window per stretch.
  const desk: IAutoMovieMotionHumanProp = {
    subject: "desk",
    frame: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [desk] },
  );
  const onDesk: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...base.prop(name),
      prepareSite: () => (): IAutoMovieRigidTransform => desk.frame,
    }),
  };
  const windows: readonly IAutoMovieMotionHumanPreparedContact[] =
    AutoMovieMotionHumanTrace.along(onDesk, {
      phases,
      effector: { type: "hand", side: "right", surface: "indexTip" },
      path: { type: "polyline", points: LIFTED },
      frame: { type: "site", entity: "desk", site: "top" },
      contact: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      start: "write",
      end: "after",
    }).contacts;
  const share = (seconds: number): number =>
    actionTime(seconds) / phases.end;
  TestValidator.predicate(
    "the contact windows are exactly the surface stretches",
    windows.length === 2 &&
      windows.every((w) => w.kind === "bear" && w.load === 0) &&
      windows[0]!.start === from / phases.end &&
      nclose(windows[0]!.end, share(first!.end)) &&
      nclose(windows[1]!.start, share(last!.start)) &&
      windows[1]!.end === to / phases.end,
  );
}
