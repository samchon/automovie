import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** The sampling step, seconds. */
const STEP: number = 1 / 30;

/**
 * `AutoMovieMotionHumanBase.route` measures a walk or run to a floor frame, and
 * `travel` performs that same route between two instants of an act, standing
 * still before and at rest after.
 *
 * On a trained m-average performer standing at the origin facing +Z, with a 2 m
 * route to a frame turned 30° left, laid out as a still wait of 0.4 s, the
 * travel phase of the route's measured seconds and a still rest of 0.5 s:
 *
 * Scenarios:
 *
 * 1. Route and travel agree: the travel's `lastFootfall` event falls exactly
 *    `route.lastFootfall` after `from`, its `arrive` event exactly
 *    `route.duration` after `from`, and it has `route.steps` heel strikes.
 * 2. The act opens on the entry posture and the first step leaves from it (no pop
 *    at the start or at `from`); every sample before `from` is the entry
 *    exactly. From the arrival a quiet stand keeps the walk's last plants while
 *    the pelvis settles over the feet, as the entry's stand held it, within the
 *    stand's sway. Samples before 0 and after the duration clamp to the ends.
 * 3. Shifting `from` by a longer wait shifts the whole walk by the same seconds:
 *    postures at `from + s` and event seconds after `from` agree to binary64
 *    rounding for two waits (time-shift invariance).
 * 4. Translating the performer and the target by one floor vector translates every
 *    root by that vector and keeps every yaw (translation invariance).
 * 5. The arrival stands on the target: the final yaw is the target's heading and
 *    the ankles' midpoint stands on the target's floor point.
 * 6. Both feet bear from the act's start until the first toe-off and from the last
 *    heel strike to the act's end: a window open at the walk's start or end
 *    stays open to the act's.
 * 7. Pace orders the measured seconds of a 6 m route: slow > normal > fast and jog
 *    > run > sprint. A faster manner (`pace` 1.5) takes fewer seconds than a
 *    slower one (0.75), and the same manner measures identically. An empty
 *    `gait` walks as the pace does, a gait of a lower Froude number takes more
 *    seconds, and a gait with a running pace is refused with `parameter` (axis
 *    `gait`).
 * 8. `facing` toward a point keeps the chest on that point while the body walks
 *    sideways along it.
 * 9. Refusals: `base` (axis `base`) for a body entered seated; `parameter` (axis
 *    `from`) for a window 1 µs shorter than the route, with the latest opening
 *    second `to - seconds` as the feasible maximum, and no feasible value when
 *    even the act's start is too late; a window exactly the route's seconds is
 *    accepted.
 * 10. Determinism: two fresh contexts give identical samples, and samples read
 *     forward, backward and shuffled are identical.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the agreement, the holds, the invariances, the arrival, the contact windows, the pace order, the facing, the refusals and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public route and travel owners and reads only the plans' postures, events, contact windows and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Expectations are the route's own measure, exact time-shift and translation relations, the target frame's heading and position, and the documented pace order, never stored outputs.
 */
export async function test_motions_authoring_base_travel(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const target: IAutoMovieMotionFrameTarget = frame({ x: 0.6, y: 0, z: 2 }, 30);
  const route: IAutoMovieMotionHumanBase.IRoute = { target };
  const measured: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, route);
  const act: IAct = travel(context, route, measured.duration, WAIT);
  const { plan, from } = act;

  // 1: route and travel agree.
  TestValidator.predicate(
    "the travel's last footfall falls the route's last footfall after from",
    nclose(eventAt(plan, "lastFootfall") - from, measured.lastFootfall, 1e-9),
  );
  TestValidator.predicate(
    "the travel arrives the route's seconds after from",
    nclose(eventAt(plan, "arrive") - from, measured.duration, 1e-9),
  );
  TestValidator.equals(
    "the travel makes the route's steps",
    plan.events.filter((e) => /HeelStrike\d+$/.test(e.name)).length,
    measured.steps,
  );

  // 2: still before from and after the arrival, clamped outside the act (the
  // opening on the entry is asserted last).
  const first: string = JSON.stringify(plan.posture(0));
  const arrival: number = from + measured.duration;
  const landed = plan.posture(arrival);
  let before: boolean = true;
  let kept: boolean = true;
  for (let t: number = 0; t <= plan.duration + 1e-12; t += STEP) {
    if (t < from) before &&= JSON.stringify(plan.posture(t)) === first;
    if (t >= arrival) {
      const p = plan.posture(t);
      // The stand keeps the walk's flat plants: its leg goals are those
      // placements, up to binary64 rounding.
      kept &&=
        vclose(p.leftAnkle, landed.leftAnkle, 1e-9) &&
        vclose(p.rightAnkle, landed.rightAnkle, 1e-9);
    }
  }
  TestValidator.predicate("the body holds the entry until from", before);
  TestValidator.predicate(
    "after the arrival the feet keep the walk's last plants",
    kept,
  );
  const settled = plan.posture(plan.duration);
  const feet: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    settled.leftAnkle,
    settled.rightAnkle,
  )(0.5);
  const entryFeet: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
  )(0.5);
  const entryOffset: number = Math.hypot(
    context.entry.posture.root.x - entryFeet.x,
    context.entry.posture.root.z - entryFeet.z,
  );
  TestValidator.predicate(
    "the stand after the arrival settles the pelvis over the feet",
    // As the entry's quiet stand holds it, plus the stand's sway: an RMS of
    // 3 mm for a trained performer, 1 cm bounding its excursion.
    Math.hypot(settled.root.x - feet.x, settled.root.z - feet.z) <=
      entryOffset + 0.01,
  );
  TestValidator.predicate(
    "samples outside the act clamp to its ends",
    JSON.stringify(plan.native(-0.25)) === JSON.stringify(plan.native(0)) &&
      JSON.stringify(plan.native(plan.duration + 0.25)) === JSON.stringify(plan.native(plan.duration)),
  );

  // 3: time-shift invariance.
  const later: IAct = travel(context, route, measured.duration, WAIT + 0.7);
  let shifted: boolean = true;
  for (let s: number = 0; s <= measured.duration; s += STEP) {
    const a = plan.posture(from + s);
    const b = later.plan.posture(later.from + s);
    // `(from + s) - from` differs from `s` by binary64 rounding (about
    // 1e-16 s); 1e-9 bounds what that moves a walk of about 1.5 m/s.
    shifted &&=
      vclose(a.root, b.root, 1e-9) &&
      nclose(a.yaw, b.yaw, 1e-9) &&
      vclose(a.leftAnkle, b.leftAnkle, 1e-9) &&
      vclose(a.rightAnkle, b.rightAnkle, 1e-9);
  }
  TestValidator.predicate("a later from shifts the whole walk", shifted);
  TestValidator.predicate(
    "a later from shifts every event by the same seconds",
    plan.events.length === later.plan.events.length &&
      plan.events.every((e, i) =>
        nclose(
          e.time - from,
          later.plan.events[i]!.time - later.from,
          1e-9,
        ),
      ),
  );

  // 4: translation invariance.
  const offset: IAutoMovieVector3 = { x: -1.3, y: 0, z: 2.1 };
  const moved: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: offset },
  );
  const movedRoute: IAutoMovieMotionHumanBase.IRoute = {
    target: frame({ x: 0.6 + offset.x, y: 0, z: 2 + offset.z }, 30),
  };
  const translated: IAct = travel(
    moved,
    movedRoute,
    AutoMovieMotionHumanBase.route(moved, movedRoute).duration,
    WAIT,
  );
  let translates: boolean = nclose(
    translated.plan.duration,
    plan.duration,
    1e-9,
  );
  for (let t: number = 0; t <= plan.duration; t += STEP) {
    const a = plan.posture(t);
    const b = translated.plan.posture(t);
    // Positions near 2 m carry binary64 rounding of about 1e-15 m per
    // operation; 1e-7 m bounds the walk solver's accumulated rounding.
    translates &&=
      nclose(b.root.x - offset.x, a.root.x, 1e-7) &&
      nclose(b.root.y, a.root.y, 1e-7) &&
      nclose(b.root.z - offset.z, a.root.z, 1e-7) &&
      nclose(b.yaw, a.yaw, 1e-7);
  }
  TestValidator.predicate(
    "translating the performer and the target translates the walk",
    translates,
  );

  // 5: the arrival stands on the target.
  const rest = plan.posture(plan.duration);
  TestValidator.predicate(
    `the arrival faces 30 degrees, reading ${rest.yaw} degrees`,
    // The walk turns its closing step onto the heading; half a degree bounds
    // the stance's foot-progression rounding.
    nclose(rest.yaw, 30, 0.5),
  );
  const ankles: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    rest.leftAnkle,
    rest.rightAnkle,
  )(0.5);
  TestValidator.predicate(
    "the arrival stands the ankles' midpoint on the target's floor point",
    // The walk's stop is the feet's midpoint (`IAutoMovieMotionHumanWalkParams.to`),
    // placed in closed form: binary64 rounding only.
    nclose(ankles.x, 0.6, 1e-9) && nclose(ankles.z, 2, 1e-9),
  );

  // 6: both feet bear before the first toe-off and after the last strike.
  const firstToeOff: number = Math.min(
    ...plan.events.filter((e) => /ToeOff\d+$/.test(e.name)).map((e) => e.time / plan.duration),
  );
  const lastStrike: number = Math.max(
    ...plan.events
      .filter((e) => /HeelStrike\d+$/.test(e.name))
      .map((e) => e.time / plan.duration),
  );
  TestValidator.predicate(
    "both feet bear from the act's start to the first toe-off",
    (["left", "right"] as const).every(
      (side) =>
        planted(plan, side, 0) && planted(plan, side, firstToeOff - 1e-6),
    ),
  );
  TestValidator.predicate(
    "both feet bear from the last heel strike to the act's end",
    (["left", "right"] as const).every(
      (side) =>
        planted(plan, side, lastStrike + 1e-6) && planted(plan, side, 1),
    ),
  );

  // 7: pace and manner order the measured seconds.
  const far: IAutoMovieMotionFrameTarget = frame({ x: 0, y: 0, z: 6 }, 0);
  const seconds = (props: Partial<IAutoMovieMotionHumanBase.IRoute>): number =>
    AutoMovieMotionHumanBase.route(context, { target: far, ...props }).duration;
  TestValidator.predicate(
    "a faster walking pace takes fewer seconds",
    seconds({ pace: "slow" }) > seconds({ pace: "normal" }) &&
      seconds({ pace: "normal" }) > seconds({ pace: "fast" }),
  );
  TestValidator.predicate(
    "a faster running pace takes fewer seconds",
    seconds({ pace: "jog" }) > seconds({ pace: "run" }) &&
      seconds({ pace: "run" }) > seconds({ pace: "sprint" }),
  );
  TestValidator.predicate(
    "a faster manner takes fewer seconds",
    seconds({ manner: { pace: 1.5 } }) < seconds({ manner: { pace: 0.75 } }),
  );
  TestValidator.equals(
    "the same manner measures identically",
    JSON.stringify(
      AutoMovieMotionHumanBase.route(context, {
        target: far,
        manner: { pace: 1.5 },
      }),
    ),
    JSON.stringify(
      AutoMovieMotionHumanBase.route(context, {
        target: far,
        manner: { pace: 1.5 },
      }),
    ),
  );

  // 7, continued: a styled walk's gait laid over the pace's.
  TestValidator.equals(
    "an empty gait walks as the pace does",
    JSON.stringify(
      AutoMovieMotionHumanBase.route(context, { target: far, gait: {} }),
    ),
    JSON.stringify(AutoMovieMotionHumanBase.route(context, { target: far })),
  );
  TestValidator.predicate(
    "a gait of a lower Froude number takes more seconds",
    seconds({ gait: { froude: 0.1 } }) > seconds({}),
  );
  TestValidator.equals(
    "an empty gait runs as the running pace does",
    JSON.stringify(
      AutoMovieMotionHumanBase.route(context, {
        target: far,
        pace: "run",
        gait: {},
      }),
    ),
    JSON.stringify(
      AutoMovieMotionHumanBase.route(context, { target: far, pace: "run" }),
    ),
  );
  TestValidator.predicate(
    "a running gait of a lower Froude number takes more seconds",
    seconds({ pace: "run", gait: { froude: 0.6 } }) > seconds({ pace: "run" }),
  );

  // 7, continued: the walk's own scales and its bounds.
  const steps = (props: Partial<IAutoMovieMotionHumanBase.IRoute>): number =>
    AutoMovieMotionHumanBase.route(context, { target: far, ...props }).steps;
  TestValidator.predicate(
    "a shorter stride takes more steps than a longer one, walking or running",
    steps({ stride: 0.7 }) > steps({ stride: 1.2 }) &&
      steps({ pace: "run", stride: 0.7 }) > steps({ pace: "run", stride: 1.2 }),
  );
  for (const [axis, props] of [
    ["stride", { stride: 2 }],
    ["armSwing", { armSwing: 3 }],
    ["elbows", { elbows: 31 }],
  ] as const) {
    const out: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanBase.route(context, { target: far, ...props }),
    );
    TestValidator.predicate(
      `${axis} outside its range is refused on ${axis}`,
      out?.kind === "parameter" && out.axis === axis,
    );
  }
  // The gait reads the beat track. An empty track leaves the ordinary clock.
  const tracks: string[] = [];
  const listening: IAutoMovieMotionHumanActionContext = {
    ...context,
    cue: (track: string) => {
      tracks.push(track);
      return [];
    },
  };
  const emptyBeat = AutoMovieMotionHumanBase.route(listening, {
    target: far,
    cadence: { cue: "drum" },
  });
  const freeBeat = AutoMovieMotionHumanBase.route(listening, { target: far });
  TestValidator.predicate(
    "an empty beat track keeps the gait's own clock",
    tracks.includes("drum") &&
      nclose(emptyBeat.duration, freeBeat.duration) &&
      emptyBeat.steps === freeBeat.steps,
  );
  // A station and a moving prop are resolved through the staged readers.
  for (const [field, props] of [
    ["station", { station: { formation: "file", slot: 1 } }],
    ["on", { on: { prop: "deck" } }],
    ["run on", { pace: "run", on: { prop: "deck" } }],
    ["walk with gait on", { gait: {}, on: { prop: "deck" } }],
  ] as const) {
    let reached: boolean = false;
    try {
      AutoMovieMotionHumanBase.route(context, {
        target: far,
        ...(props as Partial<IAutoMovieMotionHumanBase.IRoute>),
      });
    } catch {
      reached = true;
    }
    TestValidator.predicate(
      `a ${field} the stage lacks reaches the gait law`,
      reached,
    );
  }

  // 8: facing toward a point while sidestepping.
  const point: IAutoMovieVector3 = { x: 0.6, y: 0, z: 40 };
  const sidestep: IAutoMovieMotionHumanBase.IRoute = {
    target: frame({ x: 1.2, y: 0, z: 0 }, 0),
    facing: frame(point, 0),
  };
  const side: IAct = travel(
    context,
    sidestep,
    AutoMovieMotionHumanBase.route(context, sidestep).duration,
    WAIT,
  );
  let faces: boolean = true;
  for (let t: number = 0; t <= side.plan.duration; t += STEP) {
    const p = side.plan.posture(t);
    const bearing: number =
      (Math.atan2(point.x - p.root.x, point.z - p.root.z) * 180) / Math.PI;
    // The facing is read at each footprint and the root turns between them;
    // 2° bounds that interpolation for a point 40 m away.
    faces &&= Math.abs(p.yaw - bearing) <= 2;
  }
  TestValidator.predicate("the chest keeps facing the point", faces);

  const fixedHeading: IAutoMovieMotionHumanBase.IRoute = {
    target: frame({ x: 1.2, y: 0, z: 0 }, 30),
    facing: { type: "yaw", yaw: 0 },
  };
  const arrivalHeading: IAct = travel(
    context,
    fixedHeading,
    AutoMovieMotionHumanBase.route(context, fixedHeading).duration,
    WAIT,
  );
  const natural: IAutoMovieMotionHumanBase.IRoute = {
    ...fixedHeading,
    arrivalFacing: "path",
  };
  const naturalHeading: IAct = travel(
    context,
    natural,
    AutoMovieMotionHumanBase.route(context, natural).duration,
    WAIT,
  );
  TestValidator.predicate(
    "the gait can sidestep at a fixed heading and choose its arrival separately",
    nclose(arrivalHeading.plan.posture(arrivalHeading.plan.duration).yaw, 30) &&
      nclose(naturalHeading.plan.posture(naturalHeading.plan.duration).yaw, 0),
  );

  // 9: refusals.
  const seated: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { base: { kind: "seated" } },
  );
  const notStanding: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => travel(seated, route, measured.duration, WAIT),
  );
  TestValidator.predicate(
    "a seated body is refused by base",
    notStanding?.kind === "base" && notStanding.axis === "base",
  );
  const short: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => travel(context, route, measured.duration - 1e-6, WAIT),
  );
  const shortTo: number = WAIT + measured.duration - 1e-6;
  TestValidator.predicate(
    "a window shorter than the route is refused on from",
    short?.kind === "parameter" &&
      short.axis === "from" &&
      short.feasible?.kind === "range" &&
      nclose(short.feasible.maximum ?? NaN, shortTo - measured.duration, 1e-9),
  );
  const hopeless: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => travel(context, route, measured.duration / 2, 0),
  );
  TestValidator.predicate(
    "a window no opening second can fit has no feasible from",
    hopeless?.kind === "parameter" &&
      hopeless.axis === "from" &&
      hopeless.feasible === null,
  );
  TestValidator.predicate(
    "a window exactly the route's seconds is accepted",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      travel(context, route, measured.duration, WAIT),
    ) === null,
  );

  // 10: determinism.
  const fresh: IAct = travel(
    motionActionContext(body, {}),
    route,
    measured.duration,
    WAIT,
  );
  const times: number[] = [];
  for (let t: number = 0; t <= plan.duration; t += STEP) times.push(t);
  const forward: string[] = times.map((t) => JSON.stringify(plan.posture(t)));
  TestValidator.equals(
    "two fresh contexts plan identical samples",
    times.map((t) => JSON.stringify(fresh.plan.posture(t))),
    forward,
  );
  const backward: string[] = [];
  for (let i: number = times.length - 1; i >= 0; --i)
    backward[i] = JSON.stringify(plan.posture(times[i]!));
  const shuffled: string[] = [];
  for (let k: number = 0; k < times.length; ++k) {
    const i: number = (k * 37) % times.length;
    shuffled[i] = JSON.stringify(plan.posture(times[i]!));
  }
  TestValidator.equals("backward samples match", backward, forward);
  TestValidator.equals("shuffled samples match", shuffled, forward);

  // 2, continued: the act opens on the entry, and the first step leaves from
  // it, so nothing pops at the act's start or at `from`.
  TestValidator.predicate(
    "the travel opens on the entry posture",
    vclose(plan.posture(0).root, context.entry.posture.root, 1e-9) &&
      nclose(plan.posture(0).yaw, context.entry.posture.yaw, 1e-9),
  );
  TestValidator.predicate(
    "the first step leaves from the entry posture",
    vclose(plan.posture(from).root, context.entry.posture.root, 1e-9) &&
      vclose(
        plan.posture(from).leftAnkle,
        context.entry.feet.left.ankle,
        1e-9,
      ),
  );
}

/** The still wait before the first step in the reference act, seconds. */
const WAIT: number = 0.4;

/** The still rest after the arrival in the reference act, seconds. */
const REST: number = 0.5;

interface TravelObservation {
  native(time: number): IAutoMovieMotionHumanPosture;
  duration: number;
  events: readonly IAutoMovieMotionEvent[];
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];
  posture(time: number): {
    root: IAutoMovieVector3;
    yaw: number;
    leftAnkle: IAutoMovieVector3;
    rightAnkle: IAutoMovieVector3;
  };
}

/** A travel act and the second its first step opens. */
interface IAct {
  /** The base plan. */
  plan: TravelObservation;

  /** The second `from` falls at. */
  from: number;
}

/**
 * Lay out a still wait, a travel phase and a still rest, and travel the route
 * over the travel phase.
 *
 * @param context The occurrence's context.
 * @param route The route.
 * @param length The travel phase's length, seconds.
 * @param wait The still wait before it, seconds.
 * @returns The plan and the opening second.
 */
function travel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute,
  length: number,
  wait: number,
): IAct {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: wait, still: true, event: false },
      { name: "walk", length, fixed: true },
      { name: "rest", length: REST, still: true },
    ],
  });
  const base = AutoMovieMotionHumanBase.travel(context, {
    ...route,
    phases,
    start: "walk",
    end: "rest",
  });
  const native = base.tracks.find((track) => track.type === "posture");
  if (native?.type !== "posture") throw new Error("Travel must supply its authored route");
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
  const feet = context.body.poseResolution.prepareBones([
    "leftFoot",
    "rightFoot",
  ]);
  return {
    plan: {
      duration: motion.end,
      native: native.read,
      events: base.events,
      contacts: motion.contacts,
      posture(time) {
        const posture = time >= motion.end
          ? native.read(time)
          : read(time, [], undefined, context.entry.posture);
        const bones = feet.map(display(posture));
        return {
          ...posture,
          leftAnkle: bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
          rightAnkle: bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
        };
      },
    },
    from: phases.time("walk"),
  };
}

/**
 * A world frame on the floor at a point, turned about +Y.
 *
 * @param position The point, metres.
 * @param heading Degrees about +Y, positive toward the performer's left.
 * @returns The frame target.
 */
function frame(
  position: IAutoMovieVector3,
  heading: number,
): IAutoMovieMotionFrameTarget {
  const half: number = (heading * Math.PI) / 360;
  return {
    type: "world",
    transform: {
      position,
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  };
}

/**
 * The second a named event falls at.
 *
 * @param plan The plan.
 * @param name The event's name.
 * @returns Its second, or NaN when the plan has no such event.
 */
function eventAt(plan: TravelObservation, name: string): number {
  return plan.events.find(
    (e) => e.name === name,
  )?.time ?? NaN;
}

/**
 * Whether a foot's plant window is open at a share of the plan.
 *
 * @param plan The plan.
 * @param side The foot.
 * @param share The share of the plan's duration.
 * @returns Whether a plant window of that foot contains the share.
 */
function planted(
  plan: TravelObservation,
  side: "left" | "right",
  share: number,
): boolean {
  return plan.contacts.some(
    (window: IAutoMovieMotionHumanPreparedContact): boolean =>
      window.part === `${side}Foot` &&
      window.kind === "plant" &&
      share >= window.start &&
      share <= window.end,
  );
}
