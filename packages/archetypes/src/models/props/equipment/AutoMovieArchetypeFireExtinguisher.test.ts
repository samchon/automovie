import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeFireExtinguisher.test.ts",
  line: 10,
  column: 1,
} as const;

/** Buckeye's 5 lb ABC spec sheet: 16 3/8 in tall on a 4 1/4 in cylinder. */
const HEIGHT: number = 0.416;
const CYLINDER: number = 0.108;

/** An authored unit of sizes no maker's row has. */
const AUTHORED = {
  location: LOCATION,
  kind: "authored",
  height: 0.6,
  width: 0.2,
  diameter: 0.15,
  mass: 11,
} as const;

const read = (params: AutoMovieArchetypeFireExtinguisher.IParams) => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeFireExtinguisher.create(params)),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent", "pose"], sites: [] }),
  );
  return { model: publication.model, reader };
};

const units = AutoMovieArchetypeFireExtinguisher.KINDS.map((kind) =>
  kind === "authored" ? AUTHORED : { location: LOCATION, kind },
);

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

  test("closes the lever onto the carrying handle at the end of its travel, for every unit", (): void => {
    for (const unit of units) {
      const { model, reader } = read(unit);
      const travel: number = model.affordances.find(({ id }) => id === "lever")!.travel!;
      assert.ok(travel > 0, `${unit.kind} travel`);
      const pressed = { lever: [travel], pin: [0.04] } as const;
      const open = archetypeExtent(reader, "y", ["lever"]);
      const shut = archetypeExtent(reader, "y", ["lever"], pressed);
      const handle = archetypeExtent(reader, "y", ["handle"], pressed);
      assert.ok(shut.low < open.low, `${unit.kind} goes down`);
      assert.ok(
        Math.abs(shut.low - handle.high) <= 1e-6,
        `${unit.kind} meets the handle`,
      );
      assert.ok(
        archetypeExtent(reader, "y", ["web"], pressed).low > handle.high,
        `${unit.kind} web stays off the handle`,
      );
    }
  });

  test("lets the lever's web rest on the pin until the pin is out", (): void => {
    const { reader } = read(AUTHORED);
    const web = archetypeExtent(reader, "x", ["web"]);
    const pin = archetypeExtent(reader, "x", ["pin"]);
    assert.ok(pin.low < web.low && pin.high > web.high, "the pin lies under it");
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "y", ["web"]).low -
          archetypeExtent(reader, "y", ["pin"]).high,
      ) <= 1e-9,
      "touching",
    );
    const drawn = { pin: [0.04] } as const;
    assert.ok(
      archetypeExtent(reader, "x", ["pin"], drawn).low > web.high,
      "clear once drawn",
    );
    assert.ok(
      archetypeExtent(reader, "x", ["pinRing"], drawn).low > 0.04,
      "with its ring",
    );
  });

  test("keeps every unit's height, width, cylinder and mass", (): void => {
    for (const unit of units) {
      const { model, reader } = read(unit);
      const size = model.dimensions;
      const near = (actual: number, expected: number, label: string): void =>
        assert.ok(
          Math.abs(actual - expected) <= 1e-9,
          `${unit.kind} ${label}: ${actual} is not ${expected}`,
        );
      near(archetypeExtent(reader, "y").size, size.height!, "height");
      near(archetypeExtent(reader, "z", ["handle", "horn"]).size, size.width!, "width");
      near(archetypeExtent(reader, "x", ["cylinder"]).size, size.diameter!, "cylinder");
      near(model.properties!.mass, size.mass!, "mass");
    }
  });

  test("reports a size beside a maker's unit, and an authored unit without one or with a horn over its cylinder", (): void => {
    for (const [params, name] of [
      [{ location: LOCATION, kind: "lb5", height: 0.5 }, "height"],
      [{ ...AUTHORED, height: undefined }, "height"],
      [{ ...AUTHORED, height: 0.08 }, "height"],
      [{ ...AUTHORED, width: 0.15 }, "width"],
      [{ ...AUTHORED, diameter: 0.04 }, "diameter"],
      [{ ...AUTHORED, mass: 0 }, "mass"],
    ] as const) {
      const result = compiler.model.compile(
        AutoMovieArchetypeFireExtinguisher.create(params),
      );
      const faults = requireDrawnFaults(result, `${name}`);
      assert.ok(
        faults.some(({ segments }) => segments.includes(name)),
        `finding names ${name}`,
      );
    }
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
    assert.equal(tip.kind, "surface");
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
