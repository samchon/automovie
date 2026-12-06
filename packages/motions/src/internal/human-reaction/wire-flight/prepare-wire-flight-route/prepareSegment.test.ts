import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareSegment } from "./prepareSegment";

const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

test("passes its inner points at the ends of its parameter", () => {
  const p1 = { x: 0, y: 1, z: 0 };
  const p2 = { x: 2, y: 0, z: 1 };
  const point = prepareSegment({ x: -1, y: 3, z: 0 }, p1, p2, { x: 5, y: 2, z: -1 });
  assert.ok(near(point(0), p1), String(point(0).x));
  assert.ok(near(point(1), p2), String(point(1).x));
});

test("reproduces a line through evenly spaced collinear points", () => {
  const point = prepareSegment(
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 3, y: 0, z: 0 },
  );
  for (const u of [0.25, 0.5, 0.75])
    assert.ok(near(point(u), { x: 1 + u, y: 0, z: 0 }), String(u));
});

test("keeps a mirror-symmetric span symmetric and bowed along its end tangents", () => {
  // Mirrored about x = 0.5: the midpoint stays on the mirror, and the end
  // tangents (p2 - p0, p3 - p1) both point up, so the span rises above the chord.
  const point = prepareSegment(
    { x: -1, y: -1, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: -1, z: 0 },
  );
  const middle = point(0.5);
  assert.ok(Math.abs(middle.x - 0.5) < 1e-12, String(middle.x));
  assert.ok(middle.y > 0, String(middle.y));
  const early = point(0.2);
  const late = point(0.8);
  assert.ok(Math.abs(early.x + late.x - 1) < 1e-12 && Math.abs(early.y - late.y) < 1e-12);
});
