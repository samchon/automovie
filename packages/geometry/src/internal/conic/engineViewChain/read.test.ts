import { AutoMovieGeometryConicOperations } from "../../../operations/AutoMovieGeometryConicOperations";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieViewChain } from "@automovie/interface";

import { read } from "./read";

const of = AutoMovieGeometryConicOperations.of;

const E: number = Math.SQRT2 - 1;
// Four tangent-corner arcs with weight 1/sqrt(2): exactly the ellipse x^2/a^2 + y^2/b^2 = 1.
function ellipse(a: number, b: number): IAutoMovieViewChain.IInput {
  return {
    points: [[a, 0], [0, b], [-a, 0], [0, -b]],
    tangents: [[0, 1], [-1, 0], [0, -1], [1, 0]],
    shoulders: [E, E, E, E],
  };
}
// The ellipse radius at a phase.
const radiusOf = (a: number, b: number, phi: number): number =>
  (a * b) / Math.hypot(b * Math.cos(phi), a * Math.sin(phi));

test("meets the ellipse along each phase ray, wrapped to one turn", (): void => {
  const section = of(ellipse(3, 2));
  for (const phi of [0, 0.3, 1.2, Math.PI / 2, 2.5, 4, 5.9, -0.7, 7]) {
    const at = read(section, phi)!;
    assert.ok(Math.abs(Math.hypot(...at.point) - radiusOf(3, 2, phi)) < 1e-14, `${phi}`);
    assert.ok(Math.abs(Math.atan2(at.point[1], at.point[0]) - Math.atan2(Math.sin(phi), Math.cos(phi))) < 1e-14);
  }
  // A join phase reads the arc starting there, from its first end.
  const join = read(section, Math.PI / 2)!;
  assert.equal(join.index, 1);
  assert.equal(join.t, 0);
});

test("is one-sided only at a join whose curvatures differ", (): void => {
  const section = of(ellipse(3, 2));
  assert.equal(read(section, Math.PI)!.sided, false);
  const kinked = of({ ...ellipse(3, 2), shoulders: [0.3, 0.5, E, E] });
  assert.equal(read(kinked, Math.PI / 2)!.sided, true);
  assert.equal(read(kinked, 0.4)!.sided, false);
});

test("reads nothing for a faulted chain", (): void => {
  assert.equal(read(of({ ...ellipse(3, 2), shoulders: [0, E, E, E] }), 0.3), null);
});
