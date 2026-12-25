import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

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
  test("weighs the handle at least a hickory bar of its own volume, reporting a fixed whole lighter than that and the head", (): void => {
    for (const [length, head, headMass, mass] of [
      [0.85, 0.18, 3.6, 4.8],
      [0.9, 0.2, 4.5, 5.5],
      [0.95, 0.22, 5.4, 6.6],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSledgehammer.create({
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
    const faulty = compiler.model.compile(
      AutoMovieArchetypeSledgehammer.create({
        kind: "sledgehammer",
        length: 0.9,
        head: 0.2,
        headMass: 4.5,
        mass: 4.6,
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ reason }) =>
        /handle weighs .* less than 800 kg\/m3/.test(reason),
      ),
    );
    assert.doesNotThrow((): unknown =>
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSledgehammer.create({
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
      ({ id }) => id === "grip",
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
    const { headHeight, droop } = publication.model.dimensions;
    near(
      face.frame.translation,
      { x: 0, y: headHeight! / 2 - droop!, z: head.z.high },
      "the point, below the middle of the eye",
    );
    assert.ok(
      face.width !== undefined && face.width < head.x.size,
      "a point narrower than the head",
    );
  });

  test("bends a pick of the author's sizes down from its eye to a point and a chisel", (): void => {
    for (const own of [
      {},
      {
        head: 0.7,
        headWidth: 0.05,
        headHeight: 0.07,
        droop: 0.02,
        handleDiameter: 0.032,
      },
    ]) {
      const declaration = AutoMovieArchetypeSledgehammer.create({
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.2,
        mass: 4.2,
        ...own,
      });
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const size = publication.model.dimensions;
      for (const [name, value] of Object.entries(own)) assert.equal(size[name], value, name);
      const span = archetypeExtent(reader, "z", ["head"]);
      assert.ok(Math.abs(span.size - size.head!) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-9, "it stands on its eye");
      const count = crossedFaces(declaration);
      const down = (x: number, z: number, top: number): number =>
        count(["head"], { x, y: top, z }, { x, y: -0.05, z });
      const near = 0.49 * size.head!;
      const wide = 0.4 * size.headWidth!;
      assert.ok(down(0, near, 0.5) >= 2, "the point ends the front arm");
      assert.equal(down(wide, near, 0.5), 0, "narrower than the head");
      assert.ok(down(wide, -near, 0.5) >= 2, "the chisel keeps the width");
      assert.equal(
        count(
          ["head"],
          { x: 0, y: 0.5 * size.headHeight!, z: near },
          { x: 0, y: 0.5 * size.headHeight!, z: 2 * near },
        ),
        0,
        "both arms have fallen below the middle of the eye",
      );
    }
    const faulty = compiler.model.compile(
      AutoMovieArchetypeSledgehammer.create({
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.2,
        mass: 4.2,
        droop: 0.06,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ reason }) => /head reaches .* below/.test(reason)),

    );
  });

  test("takes explicit tipWidth and tipHeight on a pickaxe", (): void => {
    const narrow = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSledgehammer.create({
          kind: "pickaxe",
          length: 0.9,
          headMass: 3.2,
          mass: 4.2,
          tipWidth: 0.008,
          tipHeight: 0.01,
        }),
      ),
    ).model;
    const wider = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSledgehammer.create({
          kind: "pickaxe",
          length: 0.9,
          headMass: 3.2,
          mass: 4.2,
          tipWidth: 0.016,
          tipHeight: 0.014,
        }),
      ),
    ).model;
    assert.equal(narrow.dimensions.tipWidth, 0.008);
    assert.equal(narrow.dimensions.tipHeight, 0.01);
    const faceOf = (model: typeof narrow) =>
      model.affordances.find(({ id }) => id === "face")!;
    assert.ok(faceOf(narrow).width! < faceOf(wider).width!);
  });
});
