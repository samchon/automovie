import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";

test("units preserve exact catalogue conversion factors and SI units", () => {
  assert.equal(AutoMovieArchetypeUnits.INCH, 0.0254);
  assert.equal(AutoMovieArchetypeUnits.FOOT, 12 * 0.0254);
  assert.equal(AutoMovieArchetypeUnits.POUND, 0.45359237);
  assert.equal(AutoMovieArchetypeUnits.OUNCE, 0.45359237 / 16);
  assert.ok(Math.abs(AutoMovieArchetypeUnits.POUND_FORCE - 0.45359237 * 9.80665) <= 1e-15);
  assert.equal(AutoMovieArchetypeUnits.MILLIMETRE, 0.001);
  assert.equal(AutoMovieArchetypeUnits.CENTIMETRE, 0.01);
  assert.ok(Math.abs(AutoMovieArchetypeUnits.DEGREE * 180 - Math.PI) <= 1e-15);
});
