import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { turnMeridian } from "./turnMeridian";

test("solves a perimeter-defined meridian only once through revolution preflight and sampling", () => {
  let reads = 0;
  const mesh = turnMeridian([{
    center: { x: 0.3, y: 0 },
    radii: { x: 0.1, get perimeter() { ++reads; return 0.2 * Math.PI; } },
    from: 0, to: 360, segments: 24,
  }]);
  const y = Array.from(mesh.positions).filter((_, index) => index % 3 === 1);
  assert.ok(nclose(Math.min(...y), -0.1, 1e-12));
  assert.ok(nclose(Math.max(...y), 0.1, 1e-12));
  assert.equal(reads, 1);
});
