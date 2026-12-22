import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import { placeLevel } from "./placeLevel";
import { planFootwork } from "./planFootwork";

type Steps = Parameters<typeof planFootwork>[0]["steps"];

const still = standGait();
// A guard: the left foot ahead, the weight between both.
const guard: IGaitStance = {
  root: { position: { x: 0, y: 0.9, z: 0 }, heading: -30 },
  feet: {
    left: placeLevel({ x: 0.1, y: 0, z: 0.25 }, 0, { x: 0, y: 0, z: 0 }),
    right: placeLevel({ x: -0.1, y: 0, z: -0.25 }, -50, { x: 0, y: 0, z: 0 }),
  },
};

function plan(steps: Steps, seconds: number, entry: IGaitStance = guard): IGaitPlan {
  const result = planFootwork({ entry, body: GAIT_BODY, steps, seconds });
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function ahead(metres: number, side: "left" | "right"): IAutoMovieRigidTransform {
  const { position, rotation } = guard.feet[side];
  return { rotation, position: { ...position, z: position.z + metres } };
}

test("a step without a place carries the entered stance along", () => {
  const walk = plan([
    { side: "left", land: 0.2, place: ahead(0.3, "left") },
    { side: "right", land: 0.4, place: null },
  ], 0.5);
  const right = walk.contacts.find((contact) => contact.effector === "rightFoot" && contact.start === 0.4)!;
  assert.ok(vclose(right.place!.position, ahead(0.3, "right").position, 1e-12));
  assert.ok(qclose(right.place!.rotation, guard.feet.right.rotation, 1e-12));
  // The root keeps its place in the stance, so it moves as far as the feet.
  assert.ok(vclose(walk.end.position, { x: 0, y: 0.9, z: 0.3 }, 1e-12));
  assert.ok(nclose(walk.end.heading, -30, 1e-9));
  assert.deepEqual(walk.events.map((event) => event.second), [0.2, 0.4]);
});

test("a turned step turns the stance that follows it", () => {
  const quarter = placeLevel({ x: 0.1, y: 0, z: 0.25 }, 90, { x: 0, y: 0, z: 0 });
  const walk = plan([
    { side: "left", land: 0.2, place: quarter },
    { side: "right", land: 0.4, place: null },
  ], 0.4);
  assert.ok(nclose(walk.end.heading, 60, 1e-9));
  // A landing at the end still states where the foot stands.
  const right = walk.contacts.at(-1)!;
  assert.deepEqual([right.effector, right.start, right.end], ["rightFoot", 0.4, 0.4]);
  // From the left foot, 0.2 m to its right and 0.5 m back, turned by 90 degrees.
  assert.ok(vclose(right.place!.position, { x: 0.1 - 0.5, y: 0, z: 0.25 + 0.2 }, 1e-9));
});

test("the windows leave no gap but the swings", () => {
  const walk = plan([{ side: "left", leave: 0.1, land: 0.3, place: ahead(0.2, "left") }], 0.6);
  assert.deepEqual(walk.contacts.map(({ effector, start, end }) => [effector, start, end]), [
    ["leftFoot", 0, 0.1], ["rightFoot", 0, 0.6], ["leftFoot", 0.3, 0.6],
  ]);
});

test("a step that leaves before the other foot lands names the missing seconds", () => {
  const steps: Steps = [
    { side: "left", leave: 0, land: 0.3, place: null },
    { side: "right", leave: 0.25, land: 0.5, place: null },
  ];
  const early = planFootwork({ entry: still, body: GAIT_BODY, steps, seconds: 1 });
  assert.ok(!early.success);
  assert.match(early.errors[0]!.reason, /0\.0(5|49)/);
  // Control: the same steps a missing interval later are accepted.
  plan([steps[0]!, { ...steps[1]!, leave: 0.3 }], 1, still);
  assert.ok(!planFootwork({ entry: still, body: GAIT_BODY, steps: [{ side: "left", leave: 0.2, land: 0.2, place: null }], seconds: 1 }).success);
  assert.ok(!planFootwork({ entry: still, body: GAIT_BODY, steps, seconds: 0.2 }).success);
});

test("a planted foot within its radius stays, and one beyond it steps", () => {
  const target = ahead(0.05, "left");
  assert.equal(plan([{ side: "left", land: 0.2, place: target, stay: 0.06 }], 1).events.length, 0);
  assert.equal(plan([{ side: "left", land: 0.2, place: target, stay: 0.04 }], 1).events.length, 1);
});
