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
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";

const location = {
  file: "src/models/props/tool/AutoMovieArchetypeRake.test.ts",
  line: 14,
  column: 18,
} as const;

const SPEC = { length: 1.52, width: 0.36, mass: 1.25 } as const;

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

function build(params: Omit<AutoMovieArchetypeRake.IParams, "location">) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeRake.create({ location, ...params }),
    ),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { model, reader };
}

describe("AutoMovieArchetypeRake", (): void => {
  test("admits authored length, head width and mass and refuses nonpositive or too-short inputs", (): void => {
    for (const [length, width, mass] of [
      [1.4, 0.3, 0.9],
      [1.52, 0.36, 1.25],
      [1.65, 0.42, 1.6],
    ] as const) {
      const { model: rake, reader } = build({ kind: "rake", length, width, mass });
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12);
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["head"]).size - width) <= 1e-12,
      );
      assert.ok(Math.abs(rake.properties!.mass - mass) <= 1e-12);
    }
    for (const [bad, field] of [
      [{ ...SPEC, length: 0.03 }, "length"],
      [{ ...SPEC, width: 0 }, "width"],
      [{ ...SPEC, mass: 0 }, "mass"],
      [{ ...SPEC, kind: "hoe" as const, length: 0.1 }, "length"],
    ] as const) {
      const refused = compiler.model.compile(
        AutoMovieArchetypeRake.create({ location, kind: "rake", ...bad }),
      );
      assert.ok(!refused.success, `${field} admitted`);
      assert.ok(
        refused.errors.some(({ segments }) => segments.includes(field)),
        `names ${field}`,
      );
    }
  });

  test("works the ground with the tines' far line along +Z across the head's width", (): void => {
    const { model: rake, reader } = build({ kind: "rake", ...SPEC });
    const face = rake.affordances.find(({ id }) => id === "face")!;
    assert.ok(
      Math.abs(
        face.frame.translation.z - archetypeExtent(reader, "z", ["tines"]).high,
      ) <= 1e-12,
      "at the tines' far line",
    );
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
      face.width !== undefined &&
        Math.abs(face.width - archetypeExtent(reader, "x", ["head"]).size) <=
          1e-12,
      "across the head",
    );
  });

  test("holds the handle above the head in two hands round its own thickness", (): void => {
    for (const kind of ["rake", "hoe"] as const) {
      const { model: rake, reader } = build({ kind, ...SPEC });
      const shaft = rake.affordances.find(({ id }) => id === "shaft")!;
      const handle = archetypeExtent(reader, "y", ["handle"]);
      assert.equal(shaft.grip, "two-hand");
      assert.ok(
        shaft.aperture !== undefined &&
          Math.abs(
            shaft.aperture - archetypeExtent(reader, "x", ["handle"]).size,
          ) <= 1e-12,
        `${kind} round the handle`,
      );
      assert.ok(
        shaft.length !== undefined &&
          Math.abs(shaft.length - handle.size) <= 1e-12,
        `${kind} the handle above the head`,
      );
      assert.ok(
        Math.abs(handle.low - archetypeExtent(reader, "y", ["head"]).high) <=
          1e-12,
        `${kind} from the head's top`,
      );
    }
  });

  test("stands a hoe on its blade's lower edge, the blade reaching below the head and topping out with it", (): void => {
    const { reader } = build({ kind: "hoe", ...SPEC });
    const head = archetypeExtent(reader, "y", ["head"]);
    const blade = archetypeExtent(reader, "y", ["tines"]);
    assert.ok(
      Math.abs(archetypeExtent(reader, "y").low) <= 1e-12 &&
        Math.abs(blade.low) <= 1e-12,
      "the blade's edge on the ground",
    );
    assert.ok(head.low > blade.low, "the head stands above the ground");
    assert.ok(
      Math.abs(blade.high - head.high) <= 1e-12,
      "the blade tops out with the head",
    );
  });
});
