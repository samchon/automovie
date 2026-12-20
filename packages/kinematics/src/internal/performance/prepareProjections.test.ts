import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionFailure } from "../motion/motionFailure";
import { prepareProjections } from "./prepareProjections";
import type { IRetainedProps } from "./retainedProps";

test("a stationary drive reads its own sites without sampling unrelated actors", () => {
  let reads: number = 0;
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const props: IRetainedProps = {
    declarations: [{ id: "dial", frame, points: {} }], sites: new Map(),
    drives: {
      has: (id) => id === "dial", crankRadius: () => undefined, station: () => undefined,
      bound: () => null, pose: () => undefined,
      at: (_id, site, instant) => site === "pointer"
        ? { ...frame, position: { ...frame.position, y: instant.filmSecond } } : frame,
    },
  };
  const reader = prepareProjections({ contacts: [], custody: [], interactions: [] }, props, () => {
    ++reads;
    return { success: false, value: null, errors: [] };
  }, (instant) => instant.filmSecond <= 1);
  for (const filmSecond of [1, 0, 0.5]) {
    const result = reader.prop("dial", { filmSecond }, "pointer");
    assert.ok(result.success && result.value.position.y === filmSecond);
  }
  assert.ok(!reader.prop("dial", { filmSecond: 2 }).success);
  assert.equal(reads, 0);
});

test("dependent projections retain the original playback findings at a covered instant", () => {
  const instant = { filmSecond: 0.97 };
  const errors = [
    ...motionFailure("motion.fit", "reach", 3, "one millimetre", "The wrist misses.", ["rightArm", "point"]).errors,
    ...motionFailure("motion.fit", "range", 9, "an admitted angle", "The wrist exceeds its range.", ["rightHand"]).errors,
  ];
  const warning = { ...errors[0]!, severity: "warning" as const };
  let reads = 0;
  const reader = prepareProjections({ contacts: [], custody: [], interactions: [] }, undefined, () => {
    ++reads;
    return { success: false, value: null, errors, warnings: [warning] };
  }, () => true);
  for (const result of [
    reader.prop("tool", instant, "grip"), reader.propPose("tool", instant),
    reader.tether("tool", "cord", instant), reader.bearing("a", instant),
    reader.aim("a", { kind: "prop", subject: "tool", point: "grip" }, instant),
  ]) {
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ source }) => source), errors);
    assert.deepEqual(result.warnings?.map(({ source }) => source), [warning]);
    assert.deepEqual(result.errors.map(({ location }) => location?.filmTime), [0.97, 0.97]);
  }
  assert.equal(reads, 5);
});
