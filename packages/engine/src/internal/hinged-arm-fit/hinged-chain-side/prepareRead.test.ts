import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareRead } from "./prepareRead";

/** The mid offset across the axis, radius r, at swivel s about z from +x. */
const circle = (r: number) => (s: number) => ({
  x: r * Math.cos((s * Math.PI) / 180),
  y: r * Math.sin((s * Math.PI) / 180),
  z: 0,
});

describe("prepareRead", () => {
  test("reads the offset, reach and phase of the side on the swivel circle", () => {
    const side = { x: Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6), z: 0 };
    const read = prepareRead(side)(circle(0.2))!;
    assert.ok(nclose(read.off, 0.2, 1e-15));
    assert.ok(nclose(read.reach, 1, 1e-15));
    assert.ok(nclose(read.phase, 30, 1e-12));
  });

  test("reads a side tilted out of the circle's plane at a shorter reach", () => {
    const side = { x: 0, y: 0.6, z: 0.8 };
    const read = prepareRead(side)(circle(1))!;
    assert.ok(nclose(read.reach, 0.6, 1e-15));
    assert.ok(nclose(read.phase, 90, 1e-12));
  });

  test("declines a limb straight to within rounding", () => {
    assert.equal(prepareRead({ x: 1, y: 0, z: 0 })(circle(1e-10)), null);
  });
});
