import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { nearTarget } from "./nearTarget";

test("a target keeps an earlier joint pose until a curve takes over", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "y", "x", "y"], 1, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  }, (timed) => {
    const interval = { start: 0, end: 1 };
    const piece = {
      body: 0, interval, holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [null, null, standCurve("scalar", [15], interval), null],
      still: Float64Array.of(0, 0, 0, 25),
    };
    const target = {
      second: 0.75, statements: [], roots: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(1) }],
    };
    const initial = nearTarget(timed, [piece], target, () => false, () => false, []);
    assert.ok(initial.success);
    const earlier = { ...initial.value.bodies[0]!, values: Float64Array.of(-10, 30, 45, 60) };
    const result = nearTarget(timed, [piece], target, () => false, (_, axis) => axis === 3, [
      { second: 0.4, pose: { bodies: [earlier] }, parts: [], asked: [] },
    ]);
    assert.ok(result.success);
    // Unwritten pose, open hinge, laid curve and earlier base, respectively.
    assert.deepEqual(Array.from(result.value.bodies[0]!.values), [-10, 0, 15, 25]);
  });
});
