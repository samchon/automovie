import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import assert from "node:assert/strict";
import { test } from "vitest";

import { radius } from "./radius";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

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

test("reads the ellipse radius", (): void => {
  const at = radius(of(ellipse(3, 2)));
  for (const phi of [0, 0.4, 2, 3.5, 5]) assert.ok(Math.abs(at(phi) - radiusOf(3, 2, phi)) < 1e-14);
});

test("throws for a faulted chain, naming its fault", (): void => {
  assert.throws((): unknown => radius(of({ ...ellipse(3, 2), shoulders: [0, E, E, E] }))(0.3), /faulted \(arc 0/);
});
