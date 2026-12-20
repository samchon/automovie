import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeFireExtinguisher.test.ts",
  line: 10,
  column: 1,
} as const;

/** Buckeye's 5 lb ABC spec sheet: 16 3/8 in tall on a 4 1/4 in cylinder. */
const HEIGHT: number = 0.416;
const CYLINDER: number = 0.108;

describe("AutoMovieArchetypeFireExtinguisher", (): void => {
  test("closes the hand on the carry handle's free run, from the valve's back face to the handle's end", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeFireExtinguisher.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const valve = archetypeExtent(reader, "z", ["valve"]);
    const handle = archetypeExtent(reader, "z", ["handle"]);
    const grip = publication.model.affordances.find(({ id }) => id === "handle");
    assert.ok(grip !== undefined);
    assert.equal(grip.grip, "power");
    assert.ok(
      Math.abs((grip.length ?? 0) - (valve.low - handle.low)) <= 1e-12,
      "the free run",
    );
    assert.ok(
      Math.abs(grip.frame.translation.z - (valve.low + handle.low) / 2) <=
        1e-12,
      "at its middle",
    );
    // One hand squeezes the lever to the handle: the hold is the pair's middle, the pair's span its opening.
    const pair = archetypeExtent(reader, "y", ["handle", "lever"]);
    assert.ok(
      Math.abs(grip.frame.translation.y - (pair.low + pair.high) / 2) <= 1e-12,
      "between the handle's underside and the lever's top",
    );
    assert.ok(
      Math.abs((grip.aperture ?? 0) - pair.size) <= 1e-12,
      "opening over the squeezed pair",
    );
  });

  test("stands the cylinder on the floor within the height and sprays from the horn ahead of the cylinder along +Z", (): void => {
    const declaration = AutoMovieArchetypeFireExtinguisher.create({
      location: LOCATION,
      id: "unit",
    });
    const publication = requireArchetypeFixture(
      compiler.model.compile(declaration),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "unit");
    const y = archetypeExtent(reader, "y");
    assert.ok(
      Math.abs(y.low) <= 1e-12 && y.high <= HEIGHT + 1e-12,
      "within the height",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["cylinder"]).size - CYLINDER) <=
        1e-12,
      "the cylinder",
    );
    const nozzle = publication.model.affordances.find(
      ({ id }) => id === "nozzle",
    );
    assert.ok(nozzle !== undefined);
    assert.ok(
      nozzle.frame.translation.z >
        archetypeExtent(reader, "z", ["cylinder"]).high,
      "ahead of the cylinder",
    );
    assert.ok(
      Math.abs(
        AutoMovieGeometryQuaternion.rotateVector(nozzle.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }).z - 1,
      ) <= 1e-12,
      "along +Z",
    );
  });

  test("pulls the pin out sideways by its ring, and presses the lever by its tip behind the valve", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeFireExtinguisher.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const tip = publication.model.affordances.find(
      ({ id }) => id === "leverTip",
    );
    const ring = publication.model.affordances.find(({ id }) => id === "ring");
    const pin = publication.model.affordances.find(({ id }) => id === "pin");
    assert.ok(tip !== undefined && ring !== undefined && pin !== undefined);
    assert.ok(
      tip.frame.translation.z < archetypeExtent(reader, "z", ["valve"]).low,
      "behind the valve",
    );
    assert.equal(tip.rides, "lever");
    assert.equal(ring.rides, "pin");
    assert.ok(
      ring.frame.translation.x > archetypeExtent(reader, "x", ["pin"]).high,
      "the ring hangs off the pin's end",
    );
    // A slider travels along its frame's +X.
    assert.ok(
      Math.abs(
        AutoMovieGeometryQuaternion.rotateVector(pin.frame.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }).x - 1,
      ) <= 1e-12,
      "pulled along +X",
    );
  });
});
