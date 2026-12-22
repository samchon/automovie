import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeSledgehammer.test.ts",
  line: 14,
  column: 1,
} as const;

/** Shagbark hickory's 800 kg/m^3 dried (The Wood Database), the handle's least wood. */
const HICKORY: number = 800;

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeSledgehammer", (): void => {
  test("weighs the handle at least a hickory bar of its own volume, refusing a fixed whole lighter than that and the head", (): void => {
    for (const [length, head, headMass, mass] of [
      [0.85, 0.18, 3.6, 4.8],
      [0.9, 0.2, 4.5, 5.5],
      [0.95, 0.22, 5.4, 6.6],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSledgehammer.create({
            location: LOCATION,
            kind: "sledgehammer",
            length,
            head,
            headMass,
            mass,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12);
      assert.ok(
        Math.abs(archetypeExtent(reader, "z", ["head"]).size - head) <= 1e-12,
      );
      assert.equal(publication.model.masses.head, headMass);
      assert.equal(publication.model.properties?.mass, mass);
      const handle = {
        x: archetypeExtent(reader, "x", ["handle"]),
        y: archetypeExtent(reader, "y", ["handle"]),
      };
      const least: number =
        HICKORY * Math.PI * (handle.x.size / 2) ** 2 * handle.y.size;
      assert.ok(
        (publication.model.masses.handle ?? Number.NaN) >= least - 1e-12,
        `${length}: ${publication.model.masses.handle} under ${least}`,
      );
    }
    const refused = compiler.model.compile(
      AutoMovieArchetypeSledgehammer.create({
        location: LOCATION,
        kind: "sledgehammer",
        length: 0.9,
        head: 0.2,
        headMass: 4.5,
        mass: 4.6,
      }),
    );
    assert.equal(refused.success, false);
    assert.ok(
      refused.errors.some(({ reason }) =>
        /handle weighs .* less than 800 kg\/m3/.test(reason),
      ),
    );
    assert.doesNotThrow((): unknown =>
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSledgehammer.create({
            location: LOCATION,
            kind: "sledgehammer",
            length: 0.9,
            head: 0.2,
            headMass: 4.5,
            mass: 5.5,
          }),
        ),
      ),
    );
  });

  test("strikes with the head's whole +Z face at its middle and holds the handle above the head in two hands", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSledgehammer.create(
          {
            location: LOCATION,
            kind: "sledgehammer",
            length: 0.9,
            head: 0.2,
            headMass: 3.5,
            mass: 4.5,
          },
          1,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const head = {
      x: archetypeExtent(reader, "x", ["head"]),
      y: archetypeExtent(reader, "y", ["head"]),
      z: archetypeExtent(reader, "z", ["head"]),
    };
    const face = publication.model.affordances.find(({ id }) => id === "face");
    const shaft = publication.model.affordances.find(
      ({ id }) => id === "shaft",
    );
    assert.ok(face !== undefined && shaft !== undefined);
    near(
      face.frame.translation,
      { x: 0, y: (head.y.low + head.y.high) / 2, z: head.z.high },
      "the striking face's middle",
    );
    assert.ok(Math.abs(head.z.size - 0.2) <= 1e-12, "the given head");
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 0, z: 1 },
      "out along +Z",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      { x: 0, y: 1, z: 0 },
      "+X up",
    );
    assert.ok(
      face.width !== undefined && Math.abs(face.width - head.x.size) <= 1e-12,
      "across the whole face",
    );
    assert.equal(shaft.grip, "two-hand");
    near(
      shaft.frame.translation,
      { x: 0, y: (head.y.high + 0.9) / 2, z: 0 },
      "the handle's middle",
    );
    assert.ok(
      shaft.length !== undefined &&
        Math.abs(shaft.length - (0.9 - head.y.high)) <= 1e-12,
      "the handle above the head",
    );
    assert.ok(
      shaft.aperture !== undefined &&
        Math.abs(
          shaft.aperture - archetypeExtent(reader, "x", ["handle"]).size,
        ) <= 1e-12,
      "round the handle",
    );
  });

  test("draws a pickaxe's pick head striking with a point narrower than the head at its forward end", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSledgehammer.create(
          {
            location: LOCATION,
            kind: "pickaxe",
            length: 0.9,
            headMass: 3.5,
            mass: 4.5,
          },
          1,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const head = {
      x: archetypeExtent(reader, "x", ["head"]),
      y: archetypeExtent(reader, "y", ["head"]),
      z: archetypeExtent(reader, "z", ["head"]),
    };
    const face = publication.model.affordances.find(({ id }) => id === "face");
    assert.ok(face !== undefined);
    near(
      face.frame.translation,
      { x: 0, y: (head.y.low + head.y.high) / 2, z: head.z.high },
      "the point",
    );
    assert.ok(
      face.width !== undefined && face.width < head.x.size,
      "a point narrower than the head",
    );
  });
});
