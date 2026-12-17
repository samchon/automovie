import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createStagePrimingWireArchetype } from "./createStagePrimingWireArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

// The field wire: a 2 in ring on an 8 in stem of 0.175 in wire.
const INCH: number = AutoMovieArchetypeUnits.INCH;
const RING: number = 2 * INCH;
const WIRE: number = 0.175 * INCH;

test("stands the ring on the origin and the stem from the ring to the 10 in point", (): void => {
  const wire = requireArchetypeFixture(createStagePrimingWireArchetype({}, 1));
  const ring = archetypeExtent(wire, "y", ["ring"]);
  close(ring.low, 0, "ring foot");
  close(ring.high, RING, "ring top");
  close(archetypeExtent(wire, "x", ["ring"]).size, WIRE, "ring wire");
  const stem = archetypeExtent(wire, "y", ["stem"]);
  close(stem.low, RING, "stem root");
  close(stem.high, 10 * INCH, "point");
  close(archetypeExtent(wire, "x", ["stem"]).size, WIRE, "stem wire");
});
