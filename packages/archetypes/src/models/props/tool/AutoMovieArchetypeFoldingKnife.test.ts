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
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

const location = {
  file: "src/models/props/tool/AutoMovieArchetypeFoldingKnife.test.ts",
  line: 14,
  column: 18,
} as const;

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

function knife() {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeFoldingKnife.create({ location })),
  );
  const built = publication.model;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: built.affordances.map(({ id }) => id),
    }),
  );
  const { blade, handle, mass } = built.dimensions;
  assert.ok(blade !== undefined && handle !== undefined && mass !== undefined);
  const affordance = (id: AutoMovieArchetypeFoldingKnife.Affordance) =>
    built.affordances.find((contact) => contact.id === id)!;
  return {
    built,
    reader,
    affordance,
    blade,
    handle,
    mass,
    pivot: affordance("blade").frame.translation.z,
  };
}

describe("AutoMovieArchetypeFoldingKnife", (): void => {
  test("runs the handle from the butt along +Z and folds the blade wholly inside it, back from the pivot", (): void => {
    const { built, reader, blade, handle, mass, pivot } = knife();
    const held = archetypeExtent(reader, "z", ["handle"]);
    const folded = archetypeExtent(reader, "z", ["blade"]);
    assert.ok(
      Math.abs(held.low) <= 1e-12 && Math.abs(held.high - handle) <= 1e-12,
      "the handle's length from the butt",
    );
    assert.ok(pivot > held.low && pivot < held.high, "the pivot within the handle");
    assert.ok(Math.abs(folded.high - pivot) <= 1e-12, "the blade's root at the pivot");
    assert.ok(Math.abs(folded.size - blade) <= 1e-12, "the blade's length");
    assert.ok(folded.low >= held.low, "the folded point inside the handle");
    assert.ok(Math.abs(built.properties!.mass - mass) <= 1e-12, "the stated mass");
  });

  test("hinges the blade half a turn about X at the pivot, its point and stud riding it", (): void => {
    const { affordance } = knife();
    const hinge = affordance("blade");
    assert.equal(hinge.kind, "hinge");
    assert.equal(hinge.travel, 180);
    assert.deepEqual(hinge.parts, ["blade"]);
    near(
      hinge.frame.translation,
      { x: 0, y: 0, z: hinge.frame.translation.z },
      "the pivot on the handle's axis",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(hinge.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 1, y: 0, z: 0 },
      "the hinge axis",
    );
    assert.equal(affordance("point").rides, "blade");
    assert.equal(affordance("stud").rides, "blade");
  });

  test("opens the blade along +Z so its point lies the blade's length beyond the pivot", (): void => {
    const { reader, blade, pivot } = knife();
    const openState = { blade: [180] } as const;
    const open = requireArchetypeFixture(
      reader.read({ type: "pose", state: openState }),
    );
    const point = open.affordances.find(({ id }) => id === "point")!;
    near(
      point.frame.translation,
      { x: 0, y: 0, z: pivot + blade },
      "the open point",
    );
    const swung = archetypeExtent(reader, "z", ["blade"], openState);
    assert.ok(
      Math.abs(swung.low - pivot) <= 1e-12,
      "the open blade starts at the pivot",
    );
  });

  test("grips the handle's whole length from its underside at its middle", (): void => {
    const { reader, affordance, handle } = knife();
    const grip = affordance("grip");
    const below = archetypeExtent(reader, "y", ["handle"]).low;
    near(grip.frame.translation, { x: 0, y: below, z: handle / 2 }, "the grip");
    assert.equal(grip.grip, "power");
    assert.ok(
      grip.length !== undefined && Math.abs(grip.length - handle) <= 1e-12,
      "the handle's whole length",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: -1, z: 0 },
      "taken from below",
    );
  });
});
