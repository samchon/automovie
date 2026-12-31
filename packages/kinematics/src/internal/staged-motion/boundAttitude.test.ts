import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { unitAttitude } from "../least-work/unitAttitude";
import { boundAttitude } from "./boundAttitude";
import { checkAttitude } from "./checkAttitude";
import { checkStagedMotion } from "./checkStagedMotion";

test.each([0, 1, 2, 3])("a unit cut inside component %i keeps the original time origin for later cuts", (component) => {
  // The cubic returns to unit length at 2. A restart at 3.1 from that
  // intermediate polynomial rounds differently from the source at 0.
  const times = Float64Array.of(0, 2, 3.1, 4);
  const coefficients = new Float64Array(48);
  const at = 4 * component;
  coefficients.set([1, 1 / 4, -3 / 16, 1 / 32], at);
  for (const i of [1, 2])
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, 16 * i + at, coefficients, at, times[i]!);
  const curve: IAutoMovieStagedCurve = { kind: "attitude", width: 4, times, coefficients };
  assert.equal(checkAttitude(curve), null);
  // Alter only the curvature of the final piece. Its end is still unit
  // within rounding, but the interior cut has lost its justification.
  coefficients[32 + at + 2] = coefficients[32 + at + 2]! + Number.EPSILON;
  assert.deepEqual(checkAttitude(curve), {
    piece: 1, found: AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 16 + at, times[2]! - times[1]!),
  });
  AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, 32 + at, coefficients, 16 + at, times[2]! - times[1]!);
  assert.equal(checkAttitude(curve), null);
});

test("the unit tolerance applies independently at either end of an uncut attitude", () => {
  for (const sign of [-1, 1])
    for (const side of [0, 1])
      for (const delta of [1e-6 - Number.EPSILON, 1e-6 + Number.EPSILON]) {
        const value = 1 + sign * delta;
        const curve = dips(1, 1);
        curve.coefficients.set([0, 0, 0, 0, side ? 1 : value, side ? value - 1 : 1 - value, 0, 0], 8);
        assert.deepEqual(checkAttitude(curve), delta < 1e-6 ? null : { piece: 0, found: value });
      }
});

/** z vanishes at the minimum of w, so the minimum length is exactly w(1/2). */
function dips(minimum: number, span: number): IAutoMovieStagedCurve {
  const fall = 4 * (1 - minimum);
  return {
    kind: "attitude", width: 4, times: Float64Array.of(0, span),
    coefficients: Float64Array.of(
      0, 0, 0, 0, 0, 0, 0, 0,
      0, -1 / span, 3 / (span * span), -2 / (span * span * span),
      1, -fall / span, fall / (span * span), 0,
    ),
  };
}

test.each([1, 1 / 1024, 32])("an attitude over %d s retains the exact threshold and rejects a shorter one", (span) => {
  for (const minimum of [0.500001, 0.5]) {
    const curve = dips(minimum, span);
    assert.equal(boundAttitude(curve.coefficients, 0, span, 0.5), "safe");
    assert.equal(unitAttitude(curve), curve);
  }
  const below = dips(0.499999, span);
  assert.equal(boundAttitude(below.coefficients, 0, span, 0.5), 0.5);
  assert.notEqual(unitAttitude(below), below);
});

test("an open lower bound leaves the motion unchanged and is distinct from damage", () => {
  // w = 1/2 + (3t-1)^2 (4-3t)/8 touches the limit at 1/3. No dyadic
  // split places a knot there, so the enclosing control hull stays open.
  const open = dips(0.5, 1);
  open.coefficients.set([0, 0, 0, 0, 1, -27 / 8, 54 / 8, -27 / 8], 8);
  assert.equal(boundAttitude(open.coefficients, 0, 1, 0.5), "undecided");
  assert.equal(unitAttitude(open), open);
  const interval = { start: 0, end: 1 };
  const result = checkStagedMotion({
    type: "staged-motion", staging: "turn", digest: "", interval,
    curves: [dips(0.500001, 1), open, dips(0.499999, 1), dips(0.5, 1)],
    bodies: [], orders: [{ interval, bodies: new Int32Array(0) }],
    relations: [], events: [], instants: [],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
    ["undecided", ["curves", 1, "coefficients", 0]],
    ["damaged", ["curves", 2, "coefficients", 0]],
  ]);
  assert.equal(result.errors[0]!.value, null);
  assert.ok(Math.abs(Number(result.errors[1]!.value) - 0.499999) < 1e-15);
});
