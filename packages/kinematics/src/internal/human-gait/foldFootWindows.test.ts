import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IFootWindow } from "./IFootWindow";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitFooting } from "./IGaitFooting";
import { foldFootWindows } from "./foldFootWindows";
import { placeLevel } from "./placeLevel";
import { planFootwork } from "./planFootwork";
import { settleRoot } from "./settleRoot";
import { soleHeading } from "./soleHeading";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ball: IAutoMovieVector3 = { x: 0, y: 0, z: 0.08 };
const still = standGait();
const standing: IGaitFooting = {
  left: { bears: true, place: still.feet.left }, right: { bears: true, place: still.feet.right },
};

function level(x: number, z: number, heading: number = 0): IAutoMovieRigidTransform {
  return placeLevel({ x, y: 0, z }, heading, origin);
}
function fold(windows: readonly IFootWindow[], second: number, entry: IGaitFooting = standing): IGaitFooting {
  return foldFootWindows({ entry, windows, second });
}

test("a foot without a bearing stays, and one with a target stands on it", () => {
  const { left, right } = fold([{ side: "right", start: 0.5, end: 1, socket: ball, target: level(-0.1, 0.4), heading: 90 }], 1);
  assert.deepEqual(left, standing.left);
  // The ball lies on the target, so a foot turned to the left stands behind it.
  assert.ok(right.bears && vclose(right.place!.position, { x: -0.18, y: 0, z: 0.4 }, 1e-12));
  assert.ok(nclose(soleHeading(right.place!), 90, 1e-9));
});

test("a pivot turns the sole about its socket and leaves the socket in place", () => {
  const entry: IGaitFooting = { ...standing, left: { bears: true, place: level(0.1, 0) } };
  const pivot: IFootWindow = { side: "left", start: 0, end: 1, socket: ball, pivot: 90 };
  const whole = fold([pivot], 1, entry).left.place!;
  assert.ok(vclose(whole.position, { x: 0.1 - 0.08, y: 0, z: 0.08 }, 1e-12));
  // Halfway in time is halfway around.
  assert.ok(nclose(soleHeading(fold([pivot], 0.5, entry).left.place!), 45, 1e-9));
});

test("a foot that steps out and returns to where it was entered stands there", () => {
  const windows: IFootWindow[] = [
    { side: "right", start: 2, end: 3, socket: origin, target: still.feet.right },
    { side: "right", start: 0, end: 0.2, socket: origin },
    { side: "right", start: 0.8, end: 1.4, socket: origin, target: level(-0.1, 0.8) },
  ];
  assert.ok(vclose(fold(windows, 3).right.place!.position, still.feet.right.position, 1e-12));
  assert.ok(vclose(fold(windows, 1).right.place!.position, { x: -0.1, y: 0, z: 0.8 }, 1e-12));
  assert.deepEqual(fold(windows, 0.5).right, { bears: false, place: null });
});

test("a landing without a target is left to the pose, and a held foot is not", () => {
  const landing: IFootWindow = { side: "right", start: 0.8, end: 1, socket: origin };
  const lifted = fold([{ side: "right", start: 0, end: 0.2, socket: origin }, landing], 1);
  assert.deepEqual(lifted.right, { bears: true, place: null });
  // Control: the first bearing lasts until the second, so the foot never left.
  const held = fold([{ side: "right", start: 0, end: 0.8, socket: origin }, landing], 1);
  assert.ok(vclose(held.right.place!.position, still.feet.right.position, 1e-12));
});

test("the root moves with the soles that bear", () => {
  // The rest stance turned by 120 degrees about a point 2 m away.
  const there = standGait({ x: 2, y: 0, z: 1 }, 120);
  const both = settleRoot({ reference: still, feet: there.feet })!;
  assert.ok(vclose(both.position, there.root.position, 1e-12) && nclose(both.heading, 120, 1e-9));
  const one = settleRoot({ reference: still, feet: { left: there.feet.left, right: null } })!;
  assert.ok(vclose(one.position, there.root.position, 1e-12) && nclose(one.heading, 120, 1e-9));
  assert.equal(settleRoot({ reference: still, feet: {} }), null);
});

test("soles turned to either side of the back face backward, not forward", () => {
  const root = settleRoot({ reference: still, feet: {
    left: placeLevel(origin, 170 + GAIT_BODY.toeOut, origin), right: placeLevel(origin, 190 - GAIT_BODY.toeOut, origin),
  } })!;
  assert.ok(nclose(Math.abs(root.heading), 180, 1e-9));
});

test("the fold of a plan's own contacts ends where the plan ends", () => {
  const plan = planFootwork({ entry: still, body: GAIT_BODY, seconds: 1, steps: [
    { side: "left", land: 0.4, place: level(0.4, 0.5, 40) }, { side: "right", land: 0.8, place: null },
  ] });
  assert.ok(plan.success);
  const windows: IFootWindow[] = plan.value.contacts.map(({ effector, start, end, place }: IGaitContact): IFootWindow =>
    ({ side: effector === "leftFoot" ? "left" : "right", start, end, socket: origin, target: place! }));
  const { left, right } = fold(windows, 1);
  const root = settleRoot({ reference: still, feet: { left: left.place, right: right.place } })!;
  assert.ok(vclose(root.position, plan.value.end.position, 1e-12));
  assert.ok(nclose(root.heading, plan.value.end.heading, 1e-9));
});
