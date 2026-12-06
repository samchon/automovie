import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { polarGeometry } from "./polarGeometry";

test("reads a circle as a constant radius", (): void => {
  const jet = polarGeometry([0, 2], [-1, 0], Math.log(0.5))!;
  assert.ok(Math.abs(jet[0] - 2) < 1e-15 && Math.abs(jet[1]) < 1e-15 && Math.abs(jet[2]) < 1e-15);
});

test("reads the line x = 1 as r = sec(phi) with r'' = sec(phi)(1 + 2 tan^2 phi)", (): void => {
  const phi: number = 0.4;
  const jet = polarGeometry([1, Math.tan(phi)], [0, 1], -Infinity)!;
  assert.ok(Math.abs(jet[0] - 1 / Math.cos(phi)) < 1e-15);
  assert.ok(Math.abs(jet[1] - Math.tan(phi) / Math.cos(phi)) < 1e-15);
  assert.ok(Math.abs(jet[2] - (1 + Math.sin(phi) ** 2) / Math.cos(phi) ** 3) < 1e-14);
});

test("refuses a tangent that does not advance in phase", (): void => {
  assert.equal(polarGeometry([1, 0], [1, 0], 0), null);
  assert.equal(polarGeometry([1, 0], [0, -1], 0), null);
});
