import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";

// The maker gives 8.2 × 1.5 × 2.5 cm.
test("BIC's J26 stands to its read size with the wheel and the button on its body", (): void => {
  const { reader, model } = prepareStationery(AutoMovieArchetypeLighter.create({ model: "J26" }));
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${what}: ${actual} vs ${expected}`);
  const y = archetypeExtent(reader, "y");
  const body = archetypeExtent(reader, "y", ["body"]);
  const button = archetypeExtent(reader, "y", ["valve"]);
  near(y.low, 0, "the lighter on the table");
  near(y.high, 0.082, "the height");
  near(archetypeExtent(reader, "x", ["body"]).size, 0.025, "the width");
  near(archetypeExtent(reader, "y", ["wheel"]).low, body.high, "the wheel on the body");
  near(button.low, body.high, "the button on the body");

  const valve = stationerySite(model, "valve");
  near(valve.frame.translation.y, button.high, "the thumb on the button's top");
  assert.deepEqual(valve.parts, ["valve"]);
  assert.ok(stationerySite(model, "flame").frame.translation.y > y.high, "the flame above the lighter");
  assert.equal(stationerySite(model, "wheel").travel, 90);
  const grip = stationerySite(model, "grip");
  near(grip.length ?? 0, body.size, "the grip over the body");
  near(grip.frame.translation.y, body.size / 2, "the grip in the middle");
  assert.equal(grip.aperture, 0.015);
});
