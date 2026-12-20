import type { IAutoMovieMotionCourseSail } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSail } from "./prepareSail";
import { prepareSailReader } from "./prepareSailReader";

const sail: IAutoMovieMotionCourseSail = {
  type: "sail", heading: 135, wind: { x: 0, y: 0, z: 4 }, boom: "boom",
  hull: { mass: 228, length: 3.64, beam: 1.42, wetted: 4.2, metacentre: 0.4, keel: 0.29, depth: 0.45, vanishing: 70 },
  sails: [{ area: 5.5, height: 1.8 }],
  turn: { start: 0.2, heading: 225, rate: 30, acceleration: 45 },
};

test("a symmetric tack crosses midway and retains the same path after seeking", () => {
  const plan = prepareSail(sail, 0, 4);
  assert.ok(plan?.turn && plan.crossing !== undefined);
  const read = prepareSailReader(structuredClone(plan));
  assert.ok(read);
  const travels: Record<string, number> = {};
  const mid = read(plan.crossing, travels);
  assert.equal(travels.boom, 0);
  assert.equal(plan.crossing, (plan.turn.start + plan.turn.finish) / 2);
  const end = read(4, travels);
  assert.ok(travels.boom! > 0 && end.position.z < mid.position.z);
  read(0, travels);
  assert.ok(travels.boom! < 0);
  assert.deepEqual(read(plan.crossing), mid);
  assert.deepEqual(read(4), end);
});

test("refuse luff, a turn outside the wind line, capsize and subplaning speed", () => {
  assert.equal(prepareSail({ ...sail, heading: 180 }, 0, 4), null);
  assert.equal(prepareSail({ ...sail, turn: { ...sail.turn!, heading: 115 } }, 0, 4), null);
  assert.equal(prepareSail({ ...sail, hull: { ...sail.hull, vanishing: 0 } }, 0, 4), null);
  assert.equal(prepareSail({ type: "planing", mass: 228, beam: 1.42, deadrise: 12,
    draft: 0.2, centre: 1.65, speed: 0.4 }, 0, 4), null);
});
