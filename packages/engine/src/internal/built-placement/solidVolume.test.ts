import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidVolume } from "./solidVolume";

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });

test("sums the parts' volumes, not the volume of their bounding box", () => {
  // An L of two boxes: 6 + 1, where their box would hold 3 * 2 * 1 = 6... and more.
  assert.equal(solidVolume([box(0, 0, 0, 3, 2, 1), box(3, 0, 0, 4, 1, 1)]), 7);
  assert.equal(solidVolume([]), 0);
});

test("flat parts add nothing", () => {
  assert.equal(solidVolume([box(0, 0, 0, 1, 1, 1), box(0, 0, 0, 1, 0, 1)]), 1);
});
