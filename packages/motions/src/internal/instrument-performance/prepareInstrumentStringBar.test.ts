import { prepareInstrumentStringBar } from "./prepareInstrumentStringBar";

import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function close(actual: { x: number; y: number; z: number }, expected: { x: number; y: number; z: number }): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-12, `${axis}: ${actual[axis]} vs ${expected[axis]}`);
}

test("spans half the bar's length either side of its centre along its +X", () => {
  const bar = prepareInstrumentStringBar(
    testAffordance("string1", "bar", { x: 1, y: 2, z: 3 }, undefined, { length: 0.4 }),
  );
  close(bar.axis, { x: 1, y: 0, z: 0 });
  close(bar.start, { x: 0.8, y: 2, z: 3 });
  close(bar.end, { x: 1.2, y: 2, z: 3 });
});

test("turns the axis with the bar's frame", () => {
  // A quarter turn about +Y carries +X to -Z.
  const half: number = Math.SQRT1_2;
  const bar = prepareInstrumentStringBar(
    testAffordance("fret1", "bar", { x: 1, y: 2, z: 3 }, { x: 0, y: half, z: 0, w: half }, { length: 0.4 }),
  );
  close(bar.axis, { x: 0, y: 0, z: -1 });
  close(bar.start, { x: 1, y: 2, z: 3.2 });
  close(bar.end, { x: 1, y: 2, z: 2.8 });
});
