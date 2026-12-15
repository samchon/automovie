import assert from "node:assert/strict";
import { test } from "vitest";
import { beginStreetFixtureDraw } from "./beginStreetFixtureDraw";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";

const INCH: number = 0.0254;
const POUND: number = 0.45359237;

test("draws the kind's bands and lays the selected catalogue model's figures over them", (): void => {
  const { d } = requireArchetypeFixture(beginStreetFixtureDraw("bollard", "bollard", "steel", { model: "R-1007-04" }, 3));
  // The bollard band fixes a 36 in height; the R-1007-04 is a 4.50 in pipe of 76 lb.
  assert.ok(Math.abs((d.height ?? NaN) - 36 * INCH) <= 1e-12);
  assert.ok(Math.abs((d.diameter ?? NaN) - 4.5 * INCH) <= 1e-12);
  assert.ok(Math.abs((d.mass ?? NaN) - 76 * POUND) <= 1e-9);
});

test("refuses a fixed dimension outside the kind's band", (): void => {
  assertArchetypeRefused(beginStreetFixtureDraw("bollard", "bollard", "steel", { height: 2 }, 3), { axis: "height", value: 2 });
});
