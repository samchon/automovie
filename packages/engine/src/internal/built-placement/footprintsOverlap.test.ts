import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footprintsOverlap } from "./footprintsOverlap";

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });

test("plan footprints overlap whatever the heights", () => {
  assert.equal(footprintsOverlap(box(0, 0, 0, 2, 1, 2), box(1, 5, 1, 3, 6, 3)), true);
});

test("footprints that touch or miss on either plan axis do not", () => {
  assert.equal(footprintsOverlap(box(0, 0, 0, 1, 1, 1), box(1, 0, 0, 2, 1, 1)), false);
  assert.equal(footprintsOverlap(box(0, 0, 0, 1, 1, 1), box(0, 0, 1, 1, 1, 2)), false);
  assert.equal(footprintsOverlap(box(0, 0, 0, 1, 1, 1), box(0.5, 0, 3, 2, 1, 4)), false);
});
