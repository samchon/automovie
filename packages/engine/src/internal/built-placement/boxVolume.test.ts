import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxVolume } from "./boxVolume";

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });

test("multiplies the three extents", () => {
  assert.equal(boxVolume(box(1, 2, 3, 2, 4, 6)), 6);
});

test("a flat or inverted box holds nothing", () => {
  assert.equal(boxVolume(box(0, 0, 0, 1, 0, 1)), 0);
  assert.equal(boxVolume(box(0, 0, 0, -1, -1, 1)), 0);
  assert.equal(boxVolume(box(0, 0, 0, -1, 1, 1)), 0);
});
