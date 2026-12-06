import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { polygonsMeet } from "./polygonsMeet";

const square = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

test("finds overlap and touching by the separating axis theorem", () => {
  const shifted = square.map((p) => ({ x: p.x + 0.5, y: p.y + 0.5 }));
  assert.equal(polygonsMeet(square, shifted), true);
  const touching = square.map((p) => ({ x: p.x + 1, y: p.y }));
  assert.equal(polygonsMeet(square, touching), true);
});

test("separates disjoint polygons, including on a diagonal axis", () => {
  const far = square.map((p) => ({ x: p.x + 1.01, y: p.y }));
  assert.equal(polygonsMeet(square, far), false);
  // A triangle beyond the square's corner (1, 1): separated only along the
  // triangle's own hypotenuse normal, never along the square's axes.
  const corner = [{ x: 2.2, y: 1 }, { x: 1, y: 2.2 }, { x: 2.2, y: 2.2 }];
  assert.equal(polygonsMeet(square, corner), false);
});

test("treats a two-point polygon as a segment with both its axes", () => {
  assert.equal(polygonsMeet(square, [{ x: -1, y: 0.5 }, { x: 2, y: 0.5 }]), true);
  assert.equal(polygonsMeet(square, [{ x: -1, y: 1.5 }, { x: 2, y: 1.5 }]), false);
});
