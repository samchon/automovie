import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanWalkParams, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITravelInput } from "./ITravelInput";
import { prepareTravelClock } from "./prepareTravelClock";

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
      ...route, pace: "fast", stride: 1, gait: { swing: 0.75 },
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
