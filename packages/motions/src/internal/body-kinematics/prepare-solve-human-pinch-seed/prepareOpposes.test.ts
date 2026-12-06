import { HUMAN_PINCH_CONTACT } from "../../hand-kinematics/HUMAN_PINCH_CONTACT";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareOpposes } from "./prepareOpposes";

const pads = (thumb: { x: number; y: number; z: number }, index: { x: number; y: number; z: number }) =>
  ({ thumb: { normal: thumb }, index: { normal: index } }) as never;
const X = { x: 1, y: 0, z: 0 };
const minusX = { x: -1, y: 0, z: 0 };

test("admits pads facing each other along the line from thumb to index", () => {
  const opposes = prepareOpposes(0.01);
  assert.equal(opposes(pads(X, minusX), { x: -0.02, y: 0, z: 0 }), true);
});

test("refuses pads beyond the contact cone the pad radius allows", () => {
  const radius = 0.01;
  const limit = Math.acos(Math.cos(Math.asin(HUMAN_PINCH_CONTACT / radius)));
  const tilt = (a: number) => ({ x: -Math.cos(a), y: Math.sin(a), z: 0 });
  const opposes = prepareOpposes(radius);
  assert.equal(opposes(pads(X, tilt(limit * 0.9)), { x: -0.02, y: 0, z: 0 }), true);
  assert.equal(opposes(pads(X, tilt(limit * 1.1)), { x: -0.02, y: 0, z: 0 }), false);
  assert.equal(opposes(pads(X, minusX), { x: 0, y: 0.02, z: 0 }), false);
});
