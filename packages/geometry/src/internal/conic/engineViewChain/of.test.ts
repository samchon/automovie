import assert from "node:assert/strict";
import { test } from "vitest";

import { of } from "./of";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

const E: number = Math.SQRT2 - 1;
// Four tangent-corner arcs with weight 1/sqrt(2): exactly the ellipse x^2/a^2 + y^2/b^2 = 1.
function ellipse(a: number, b: number): IAutoMovieViewChain.IInput {
  return {
    points: [[a, 0], [0, b], [-a, 0], [0, -b]],
    tangents: [[0, 1], [-1, 0], [0, -1], [1, 0]],
    shoulders: [E, E, E, E],
  };
}

test("prepares the ellipse arcs, their spans and their end curvatures", (): void => {
  const section = of(ellipse(3, 2));
  assert.equal(section.fault, null);
  assert.equal(section.arcs.length, 4);
  assert.deepEqual(section.arcs[0]!.control, [3, 2]);
  assert.equal(section.arcs[0]!.weight, E / (1 - E));
  assert.deepEqual(section.arcs.map((arc) => arc.span[0]), [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]);
  assert.equal(section.arcs[3]!.span[1], 2 * Math.PI);
  // Ellipse vertex curvatures: a / b^2 at (a, 0) and b / a^2 at (0, b).
  assert.ok(Math.abs(section.arcs[0]!.curvature[0] - 3 / 4) < 1e-14);
  assert.ok(Math.abs(section.arcs[0]!.curvature[1] - 2 / 9) < 1e-14);
  assert.ok(Math.abs(section.joins[1]!.before - section.joins[1]!.after) < 1e-14);
});

test("names each refused premise", (): void => {
  const base = ellipse(3, 2);
  assert.match(of({ ...base, points: base.points.slice(0, 2) }).fault!, /at least 3 points/);
  assert.match(of({ ...base, points: [[0, 0], ...base.points.slice(1)] }).fault!, /stands on the path point/);
  assert.match(of({ ...base, tangents: [[0, 0], ...base.tangents.slice(1)] }).fault!, /tangent is zero/);
  assert.match(of({ ...base, shoulders: [1, E, E, E] }).fault!, /outside \(0, 1\)/);
  assert.match(of({ ...base, points: [[3, 0], [0, -2], [-3, 0], [0, 2]] }).fault!, /within one turn/);
  assert.match(of({ ...base, tangents: [[0, 1], [0, 1], [0, -1], [1, 0]] }).fault!, /parallel/);
  assert.match(of({ ...base, tangents: [[0, -1], [-1, 0], [0, -1], [1, 0]] }).fault!, /meet behind/);
});
