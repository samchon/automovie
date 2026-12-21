import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanWalkParams, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITravelInput } from "./ITravelInput";
import { locomoteToRoute } from "./locomoteToRoute";
import { prepareTravelClock } from "./prepareTravelClock";
import { scaleTravelClock } from "./scaleTravelClock";

const entry: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const steps: IAutoMovieMotionHumanWalkParams.ISteps = {
  lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04,
};
const part: ITravelInput["part"] = {
  type: "travel",
  props: {
    start: "start", end: "end", steps, gait: {}, arrivalFacing: "path",
    target: { type: "world", transform: { ...entry, position: { x: 0, y: 0, z: 0.6 } } },
  },
};

// Metre and second comparisons allow rounding in unit-scale products and sums.
const rounding: number = 1e-14;

test("a 60 cm walk on the input clock includes a full closing step", () => {
  const result: ReturnType<typeof prepareTravelClock> = prepareTravelClock({ part, entry });
  assert.ok(result.success);
  const { seconds, footfalls } = result.value;
  assert.ok(nclose(seconds, 1.5, rounding));
  assert.deepEqual(footfalls.map((foot) => foot.side), ["left", "right", "left"]);
  for (const [i, foot] of footfalls.entries()) {
    assert.ok(nclose(foot.time, [0.5, 1, 1.5][i]!, rounding));
    assert.ok(nclose(foot.leave, [0.1, 0.6, 1.1][i]!, rounding));
    assert.ok(nclose(foot.point.z, [0.3, 0.6, 0.6][i]!, rounding));
  }
});

test("a quarter-step double support keeps its own subdivision when rescaled", () => {
  const { steps, ...route } = part.props;
  assert.ok(steps);
  const measure = { hipHeight: 1 };
  const plan = prepareTravelClock({ entry, measure,
    part: { type: "travel", props: { ...route, gait: { swing: 0.75, lift: 0.04 } } } });
  assert.ok(plan.success);
  assert.equal(plan.value.lift, 0.04);
  const scaled = scaleTravelClock(plan.value, 3);
  assert.ok(scaled.success);
  const { footfalls } = scaled.value;
  for (const [i, step] of footfalls.entries()) {
    assert.deepEqual(step.leaveFraction, [4 * i + 1, 4 * footfalls.length]);
    assert.equal(step.leave, 3 * (4 * i + 1) / (4 * footfalls.length));
  }
  for (const gait of [{ swing: 0 }, { swing: 1.01 }, { lift: 0 }])
    assert.ok(!prepareTravelClock({ entry, measure, part: { type: "travel", props: { ...route, gait } } }).success);
});

test("a reversed heading keeps its world floor and splits a partial advance evenly", () => {
  const start: IAutoMovieRigidTransform = {
    position: { x: 2, y: 1, z: 4 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
  };
  const result: ReturnType<typeof prepareTravelClock> = prepareTravelClock({
    entry: start,
    part: { type: "travel", props: {
      ...part.props, steps: { ...steps, lead: "right", swing: 1 },
      target: { kind: "point", frame: "performer", at: { x: 0, y: 0, z: 0.5 } },
    } },
  });
  assert.ok(result.success);
  assert.equal(result.value.footfalls[0]!.side, "right");
  assert.ok(nclose(result.value.footfalls[0]!.leave, 0, 0));
  assert.ok(vclose(result.value.footfalls[0]!.point, { x: 2, y: 1, z: 3.75 }, rounding));
  assert.ok(vclose(result.value.exit.position, { x: 2, y: 1, z: 3.5 }, rounding));
});

test("a missing or competing step clock and independent invalid dimensions are identified", () => {
  const { steps: omitted, ...route } = part.props;
  assert.ok(omitted);
  const missing: ReturnType<typeof prepareTravelClock> = prepareTravelClock({
    entry, part: { type: "travel", props: route },
  });
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors[0]?.segments, ["props", "steps"]);
  const invalid: ReturnType<typeof prepareTravelClock> = prepareTravelClock({
    entry, part: { type: "travel", props: {
      ...route, pace: { speed: 1.72, hipHeight: 0.93 }, stride: 1, gait: { swing: 0.75 },
      steps: { ...steps, length: 0, period: -1, lift: 0, swing: 2 },
    } },
  });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((e) => e.segments.at(-1)),
    ["length", "period", "swing", "lift", "pace", "stride", "gait"]);
});

test("travel refuses missing measures, turns, changes of floor and collapsed times", () => {
  for (const edit of [
    { target: { kind: "point", frame: "stature", at: { x: 0, y: 0, z: 1 } } },
    { arrivalFacing: { type: "yaw", yaw: 45 } },
    { target: { type: "world", transform: { ...entry, position: { x: 0, y: 1, z: 1 } } } },
    { target: { type: "world", transform: entry } },
    { steps: { ...steps, swing: Number.MIN_VALUE } },
    { steps: { ...steps, period: Number.MAX_VALUE } },
    { steps: { ...steps, length: Number.MIN_VALUE } },
  ] satisfies Partial<ITravelInput["part"]["props"]>[]) {
    const result: ReturnType<typeof prepareTravelClock> = prepareTravelClock({
      entry, part: { type: "travel", props: { ...part.props, ...edit } },
    });
    assert.ok(!result.success && result.errors.length);
  }
});

test("measured walking reads the hip once per plan and explicit steps never read it", () => {
  let reads = 0;
  const measure = { get hipHeight() { ++reads; return 0.93; } };
  assert.ok(prepareTravelClock({ entry, part, measure }).success);
  assert.equal(reads, 0);
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const plan = prepareTravelClock({ entry, measure,
    part: { type: "travel", props: { ...route, target: {
      kind: "point", frame: "world", at: { x: 0, y: 0, z: 100 },
    } } } });
  assert.ok(plan.success && plan.value.footfalls.length > 100);
  assert.equal(reads, 1);
  for (const change of [{ pace: { froude: 0.6, duty: 0.4 } }, { stride: 0 }, { stride: 1.5 }] as const)
    assert.ok(!prepareTravelClock({ entry, measure,
      part: { type: "travel", props: { ...route, ...change } } }).success);
});

test("rejects invalid speed scales and overlapping running stances", () => {
  const { steps, ...route } = part.props;
  assert.ok(steps);
  for (const pace of [{ froude: 0 }, { speed: -1, hipHeight: 1 }, { speed: 1, hipHeight: 0 },
    { froude: 1, duty: 0 }, { froude: 1, duty: 0.5 }]) {
    const result = prepareTravelClock({ entry, measure: { hipHeight: 0.93, thigh: 0.4, shank: 0.4 },
      part: { type: "travel", props: { ...route, pace } } });
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.segments.at(-1), "pace");
  }
});

test("a measured two metre walk restores normal pace and scales slow and fast steps", () => {
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const target = { kind: "point", frame: "world", at: { x: 0, y: 0, z: 2 } } as const;
  for (const pace of [undefined, { speed: 0.82, hipHeight: 0.93 }, { speed: 1.72, hipHeight: 0.93 }] as const) {
    const plan = prepareTravelClock({ entry, measure: { hipHeight: 0.93 },
      part: { type: "travel", props: { ...route, target, pace } } });
    assert.ok(plan.success, JSON.stringify(plan));
    assert.equal(plan.value.footfalls[0]!.side, "right");
    assert.equal(plan.value.footfalls.length, 4);
    const speed = pace?.speed ?? Math.sqrt(0.25 * 9.80665 * 0.93);
    assert.ok(nclose(plan.value.advance / plan.value.period, speed, rounding));
    assert.ok(plan.value.lift > 0.05 && plan.value.lift < 0.07);
    assert.deepEqual(plan.value.exit.position, target.at);
  }
});

test("an unpaced walk fits its closing step to the shared release in one pass", () => {
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  let reads = 0;
  const measure = { get hipHeight() { ++reads; return 0.93; } };
  const input = { entry, measure, part: { type: "travel", props: { ...route,
    target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 3 } },
  } } } as const;
  const result = prepareTravelClock({ ...input, seconds: 4 });
  assert.ok(result.success);
  assert.equal(reads, 1);
  assert.equal(result.value.footfalls.at(-1)?.time, 4);
  assert.equal(result.value.seconds, 4);
  assert.equal(result.value.period, 4 / result.value.footfalls.length);
  for (const seconds of [0, 0.1, Infinity])
    assert.ok(!prepareTravelClock({ ...input, seconds }).success);
  assert.ok(!prepareTravelClock({ ...input, part, seconds: 4 }).success);
});

test("approaching a person or prop with gap and side stops at sternum-offset distance facing the target", () => {
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const measure = { hipHeight: 0.93, thigh: 0.43, shank: 0.43 };
  const partnerRot = { x: 0, y: 1, z: 0, w: 0 }; // yaw 180° (facing -Z)
  const personTarget = { kind: "person" as const, subject: "b", region: "sternum" as const };
  const front = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route, arrivalFacing: undefined, target: personTarget,
      gap: { distance: 1 },
    } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3.0 }, rotation: partnerRot }, sternum: 0.12 },
  });
  assert.ok(front.success, JSON.stringify(front));
  assert.ok(vclose(front.value.exit.position, { x: 0, y: 0, z: 1.88 }, 1e-12));
  assert.ok(nclose(front.value.exit.rotation.w, 1, 1e-12));

  const rightSide = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route, arrivalFacing: undefined, target: personTarget,
      gap: { distance: 0.38, from: "right" },
    } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 2.0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, sternum: 0.12 },
  });
  assert.ok(rightSide.success, JSON.stringify(rightSide));
  // Partner faces +Z -> right is -X -> stop at (-0.5, 0, 2.0) facing +X (+90°).
  assert.ok(vclose(rightSide.value.exit.position, { x: -0.5, y: 0, z: 2.0 }, 1e-12));

  const propTarget = { kind: "prop" as const, subject: "switch", point: "press" };
  const prop = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route, arrivalFacing: undefined, target: propTarget,
      gap: { distance: 0.15 },
    } },
    resolved: { target: { position: { x: 0, y: 1.1, z: 2.0 } }, sternum: 0.1 },
  });
  assert.ok(prop.success, JSON.stringify(prop));
  assert.ok(vclose(prop.value.exit.position, { x: 0, y: 0, z: 1.75 }, 1e-12));

  const moving = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route, arrivalFacing: undefined, target: personTarget,
      gap: { distance: 1.6, from: "behind" }, track: "pace",
    } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3.0 }, rotation: partnerRot }, sternum: 0.1, stationary: false },
  });
  assert.ok(!moving.success);

  // Negative and varied inputs: negative gap, unmeasured handing, missing orientation for side,
  // missing resolved target, measured handing, and elevated world point with gap.
  assert.ok(!prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: { ...route, arrivalFacing: undefined, target: personTarget, gap: { distance: -0.1 } } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3.0 }, rotation: partnerRot }, sternum: 0.1 },
  }).success);
  assert.ok(!prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: { ...route, arrivalFacing: undefined, target: personTarget, gap: { distance: { type: "armReach", elbow: 35, dropShare: 0.25 } } } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3.0 }, rotation: partnerRot }, sternum: 0.1 },
  }).success);
  const handing = prepareTravelClock({
    entry, measure: { ...measure, upperArm: 0.3, forearm: 0.27 },
    part: { type: "travel", props: { ...route, arrivalFacing: undefined, target: personTarget, gap: { distance: { type: "armReach", elbow: 35, dropShare: 0.25 } } } },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3.0 }, rotation: partnerRot }, sternum: 0.1 },
  });
  assert.ok(handing.success && handing.value.exit.position.z > 1.5 && handing.value.exit.position.z < 2.2);
  assert.ok(!prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: { ...route, arrivalFacing: undefined, target: propTarget, gap: { distance: 0.5, from: "front" } } },
    resolved: { target: { position: { x: 0, y: 1.1, z: 2.0 } }, sternum: 0.1 },
  }).success);
  assert.ok(!prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: { ...route, arrivalFacing: undefined, target: personTarget, gap: { distance: 1 } } },
  }).success);
  const pointWithGap = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route, arrivalFacing: undefined,
      target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 3.0 } },
      gap: { distance: 0.5 },
    } },
    resolved: { sternum: 0.1 },
  });
  assert.ok(pointWithGap.success);
  assert.ok(vclose(pointWithGap.value.exit.position, { x: 0, y: 0, z: 2.4 }, 1e-12));
});

test("arm reach projects the authored bend and drop and refuses unreachable heights", () => {
  function approach(elbow: number, dropShare: number): ReturnType<typeof prepareTravelClock> {
    return prepareTravelClock({
      entry, measure: { upperArm: 0.3, forearm: 0.4 },
      part: { type: "travel", props: {
        ...part.props,
        target: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 3 } },
        gap: { distance: { type: "armReach", elbow, dropShare } },
      } },
    });
  }
  // A right angle gives a 50 cm reach. Dropping 30 cm leaves 40 cm horizontally.
  for (const [bend, drop, z] of [[90, 3 / 7, 2.2], [90, 0, 2], [0, 0, 1.6]] as const) {
    const result = approach(bend, drop);
    assert.ok(result.success, JSON.stringify(result));
    assert.ok(nclose(result.value.exit.position.z, z, rounding));
  }
  for (const [bend, drop] of [[90, 1], [-1, 0], [181, 0], [0, -1], [0, NaN]] as const)
    assert.ok(!approach(bend, drop).success);
});

test("turning and via routes scale to agreed timing within fast walking speed and refuse unphysical speed", () => {
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const measure = { hipHeight: 0.93, thigh: 0.43, shank: 0.43 };
  const turned = prepareTravelClock({
    entry, measure, seconds: 3.5,
    part: { type: "travel", props: {
      ...route,
      via: [{ type: "world", transform: { ...entry, position: { x: 0, y: 0, z: 1 } } }],
      target: { type: "world", transform: { ...entry, position: { x: 1, y: 0, z: 1 } } },
      arrivalFacing: { type: "yaw", yaw: 180 },
    } },
  });
  assert.ok(turned.success, JSON.stringify(turned));
  assert.equal(turned.value.seconds, 3.5);
  assert.equal(turned.value.footfalls.at(-1)?.time, 3.5);
  assert.ok(turned.value.spans && turned.value.spans.length >= 3);
  // Refuses unphysically fast agreed timing on a turning route and refuses explicit-step turns.
  assert.ok(!prepareTravelClock({
    entry, measure, seconds: 0.2,
    part: { type: "travel", props: {
      ...route,
      target: { type: "world", transform: { ...entry, position: { x: 2, y: 0, z: 0 } } },
      arrivalFacing: "path",
    } },
  }).success);
  assert.ok(!prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...part.props,
      target: { type: "world", transform: { ...entry, position: { x: 1, y: 0, z: 0 } } },
    } },
  }).success);
});

test("mild mat step-off is admitted over a positive run while steep drops and vertical-only steps are refused", () => {
  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const measure = { hipHeight: 0.93, thigh: 0.43, shank: 0.43 };
  const matEntry: IAutoMovieRigidTransform = {
    position: { x: 1.4, y: 0.0127, z: 1.0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const stepOff = prepareTravelClock({
    entry: matEntry, measure,
    part: { type: "travel", props: {
      ...route, pace: { froude: 0.6, duty: 0.4 },
      target: { type: "world", transform: { position: { x: -0.3, y: 0, z: 2.2 }, rotation: matEntry.rotation } },
      arrivalFacing: "path",
    } },
  });
  assert.ok(stepOff.success, JSON.stringify(stepOff));
  assert.ok(stepOff.value.spans && stepOff.value.spans.length >= 2);
  // Opening turn stays on the mat (y = 0.0127); straight run lands on y = 0.
  assert.equal(stepOff.value.spans[0]!.exit.position.y, 0.0127);
  const runSpan = stepOff.value.spans.at(-1)!;
  assert.equal(runSpan.exit.position.y, 0);
  for (const foot of runSpan.footfalls) assert.equal(foot.point.y, 0);
  // Refuse > 30 mm drop, steep > 5% grade, and zero-distance vertical change.
  for (const targetPos of [
    { x: 1.4, y: 0, z: 1.0 },
    { x: 1.4, y: 0, z: 1.1 },
    { x: 1.4, y: -0.05, z: 4.0 },
  ]) {
    assert.ok(!prepareTravelClock({
      entry: matEntry, measure,
      part: { type: "travel", props: {
        ...route,
        target: { type: "world", transform: { position: targetPos, rotation: matEntry.rotation } },
      } },
    }).success);
  }
});

test("locomoteToRoute translates run, backpedal and medium-drag walks and gait styles preserve crouch and tiptoe parameters", () => {
  const measure = { hipHeight: 0.93, thigh: 0.43, shank: 0.43 };
  const goal = { x: 0, y: 0, z: 4 };
  const backpedal = locomoteToRoute(
    { type: "stepLocomote", props: { mode: "backpedal", start: "s", end: "e", path: [{ x: 0, y: 0, z: -2 }] } },
    entry, measure,
  );
  assert.ok(backpedal.success);
  assert.equal(backpedal.value.props.facing, "entry");
  assert.equal(backpedal.value.props.arrivalFacing, "entry");

  const run = locomoteToRoute(
    { type: "stepLocomote", props: { mode: "run", start: "s", end: "e", path: [goal] } },
    entry, measure, 2,
  );
  assert.ok(run.success);
  assert.ok(run.value.props.pace && "duty" in run.value.props.pace && run.value.props.pace.duty !== undefined);

  const water = locomoteToRoute(
    { type: "stepLocomote", props: { mode: "walk", start: "s", end: "e", path: [goal], medium: [{ type: "water", depth: 0.4 }] } },
    entry, measure,
  );
  const sand = locomoteToRoute(
    { type: "stepLocomote", props: { mode: "walk", start: "s", end: "e", path: [goal], medium: [{ type: "sand", depth: 0.1 }] } },
    entry, measure,
  );
  assert.ok(water.success && sand.success);
  assert.ok(water.value.props.pace && "froude" in water.value.props.pace && water.value.props.pace.froude < 0.25);
  assert.ok(sand.value.props.pace && "froude" in sand.value.props.pace && sand.value.props.pace.froude < 0.25);

  const { steps: explicit, ...route } = part.props;
  assert.ok(explicit);
  const crouch = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route,
      target: { type: "world", transform: { ...entry, position: goal } },
      gait: { froude: 0.05, bob: { mean: -0.25, amplitude: 0 } },
    } },
  });
  assert.ok(crouch.success);
  assert.ok(nclose(crouch.value.pelvisDrop!, 0.25 * measure.hipHeight, rounding));
  assert.ok(crouch.value.advance < 0.45);

  const tiptoe = prepareTravelClock({
    entry, measure,
    part: { type: "travel", props: {
      ...route,
      target: { type: "world", transform: { ...entry, position: goal } },
      gait: { froude: 0.03, heels: 20, arms: { shoulder: 18, elbow: 12, swing: 0.4 } },
    } },
  });
  assert.ok(tiptoe.success);
  assert.equal(tiptoe.value.heels, 20);
  assert.deepEqual(tiptoe.value.arms, { shoulder: 18, elbow: 12, swing: 0.4 });
});
