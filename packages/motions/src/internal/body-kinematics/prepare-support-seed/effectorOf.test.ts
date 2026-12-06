import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { LEFT_ARM } from "./LEFT_ARM";
import { LEFT_LEG } from "./LEFT_LEG";
import type { Target } from "./Target";
import { effectorOf } from "./effectorOf";

const target = (goal: { x: number; y: number; z: number }, axes?: ("x" | "y" | "z")[]) =>
  ({ bone: "leftFoot", goal, ...(axes === undefined ? {} : { axes }) }) as Target;

test("holds every axis unless the target names some", () => {
  const all = effectorOf("leftHand", target({ x: 0, y: 1, z: 0 }));
  assert.deepEqual([all.x, all.y, all.z], [true, true, true]);
  assert.equal(all.limb, LEFT_ARM);
  const plan = effectorOf("leftFoot", target({ x: 0, y: 1, z: 0 }, ["x", "z"]));
  assert.deepEqual([plan.x, plan.y, plan.z], [true, false, true]);
});

test("lets a foot settle on the floor only for a floor goal free in height", () => {
  assert.equal(effectorOf("leftFoot", target({ x: 0, y: 0, z: 0 }, ["x", "z"])).floor, true);
  assert.equal(effectorOf("leftFoot", target({ x: 0, y: 0, z: 0 })).floor, false);
  assert.equal(effectorOf("leftFoot", target({ x: 0, y: 0.1, z: 0 }, ["x"])).floor, false);
  assert.equal(effectorOf("leftHand", target({ x: 0, y: 0, z: 0 }, ["x"])).floor, false);
  assert.equal(effectorOf("leftFoot", target({ x: 0, y: 0, z: 0 }, ["x"])).limb, LEFT_LEG);
  assert.equal(effectorOf("seat", target({ x: 0, y: 0, z: 0 })).limb, undefined);
});
