import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGaitStance } from "../human-gait/IGaitStance";
import { placeLevel } from "../human-gait/placeLevel";
import { prepareGuide } from "../human-gait/prepareGuide";
import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { planPull } from "./planPull";

const square: number = Gravity.STANDARD / GAIT_BODY.centreHeight;
const w: number = Math.sqrt(square);
const entry: IGaitStance = {
  root: { position: { x: 0, y: 0.95, z: -0.05 }, heading: 0 },
  feet: {
    left: placeLevel({ x: 0.1, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }),
    right: placeLevel({ x: -0.1, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }),
  },
};
// The soles reach 0.185 m ahead of the weight and 0.085 m behind it.
const TOES: number = 0.185;

type Props = Parameters<typeof planPull>[0];
/** Pull forward with the acceleration that a lean of some metres balances. */
function pull(lean: number, end: number, more: Partial<Props> = {}): ReturnType<typeof planPull> {
  return planPull({ entry, body: GAIT_BODY, pull: { start: 0.5, end, acceleration: { x: 0, y: 0, z: lean * square } }, ...more });
}

test("a held pull hangs the weight back by its force over the stiffness and returns after it", () => {
  const result = pull(0.05, 20.5);
  assert.ok(result.success);
  const { plan, fall } = result.value;
  assert.equal(fall, null);
  assert.deepEqual(plan.events.map(({ name }) => name), ["braced"]);
  const read = prepareGuide(plan.guide);
  assert.ok(vclose(read(0.4).position, entry.root.position, 1e-12));
  assert.ok(nclose(read(20.5).position.z, -0.05 - 0.05, 1e-9));
  assert.ok(nclose(read(plan.events[0]!.second).position.z, -0.1 + 0.001, 1e-6));
  assert.ok(nclose(plan.end.position.z, -0.05, 2e-3));
});

test("a drawn body goes over where its capture point leaves the toes", () => {
  const lean: number = 0.1;
  const result = pull(lean, 5, { outcome: "drawn" });
  assert.ok(result.success);
  const { plan, fall } = result.value;
  const broken: number = Math.log(1 + TOES / lean) / w;
  assert.deepEqual(plan.events.map(({ name }) => name), ["kuzushi"]);
  assert.ok(nclose(plan.seconds, 0.5 + broken, 1e-6));
  assert.ok(vclose(fall!.direction, { x: 0, y: 0, z: 1 }, 1e-12));
  // The weight ends where the point stands behind the toes by its speed.
  const { position, velocity } = prepareGuide(plan.guide)(plan.seconds);
  assert.ok(nclose(position.z + velocity.z / w, -0.05 + TOES, 1e-6));
  assert.ok(nclose(GAIT_BODY.centreHeight * Math.sin(fall!.topple.angle), position.z + 0.05, 1e-9));
});

test("a pull that the soles or the time deny is refused", () => {
  assert.equal(pull(0.08, 5, { outcome: "resist" }).success, true);
  assert.equal(pull(0.09, 5, { outcome: "resist" }).success, false);
  // Without a declared answer the same pull draws the body along.
  const open = pull(0.09, 5);
  assert.ok(open.success && open.value.fall);
  assert.equal(pull(0.1, 0.6, { outcome: "drawn" }).success, false);
});
