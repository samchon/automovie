import assert from "node:assert/strict";
import { test } from "vitest";

import { transformHumanNativeSourceAngle } from "./transformHumanNativeSourceAngle";

test("an off-knot support retains the analytic tangent and both derivatives", () => {
  const knots = [{ site: "a", station: 0, value: 0 }, { site: "b", station: 20, value: 1 }];
  const source = transformHumanNativeSourceAngle({ knots }, 2, 1, [10, 10, 20, 25]);
  assert.deepEqual(source.knots.map((k) => k.station), [0, 10, 20]);
  const middle = source.knots[1]!;
  const s = Math.sin(0.5);
  const c = Math.cos(0.5);
  const r = 4 * c * c + s * s;
  assert.ok(Math.abs(middle.value - Math.atan2(s, 2 * c)) < 1e-12);
  assert.ok(Math.abs(middle.jet!.first! - 2 / r) < 1e-12);
  assert.ok(Math.abs(middle.jet!.second! - 12 * s * c / (r * r)) < 1e-12);
  assert.equal(knots.length, 2);
});
