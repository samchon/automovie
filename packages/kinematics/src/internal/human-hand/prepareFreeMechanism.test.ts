import { vclose } from "@automovie/config";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFreeMechanism } from "./prepareFreeMechanism";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const hinge: Frame = { position: { x: 0, y: 0, z: 0 }, rotation };
const handle: Frame = { position: { x: 0.8, y: 1, z: 0 }, rotation };

test("a loaded swing of a free leaf needs the time that the hand's force gives it", () => {
  // 40 N at 0.8 m less 2 N m of friction leaves 30 N m. A quarter turn of 12 kg m^2 then
  // takes sqrt(10 / sqrt(3) * (pi / 2) * 12 / 30) = 1.905 s at least.
  const swing = { type: "swing", angle: 90, load: { inertia: 12, frictionTorque: 2, maxForce: 40 } } as const;
  const slow = prepareFreeMechanism(swing, handle, hinge, { start: 1, end: 3 });
  assert.ok(slow.success);
  assert.ok(vclose(slow.value(3).position, { x: 0, y: 1, z: -0.8 }, 1e-12));
  const quick = prepareFreeMechanism(swing, handle, hinge, { start: 1, end: 2.8 });
  assert.ok(!quick.success);
  assert.deepEqual([quick.errors[0]!.kind, quick.errors[0]!.segments], ["range", ["mechanism", "load"]]);
  assert.ok(prepareFreeMechanism({ type: "swing", angle: 90 }, handle, hinge, { start: 1, end: 2.8 }).success);
});
