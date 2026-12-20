import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

function knife() {
  const built = requireArchetypeFixture(AutoMovieArchetypeFoldingKnife.create());
  const { blade, handle, mass } = built.dimensions;
  assert.ok(blade !== undefined && handle !== undefined && mass !== undefined);
  return { built, blade, handle, mass, pivot: built.affordance("blade").frame.translation.z };
}

describe("AutoMovieArchetypeFoldingKnife", (): void => {
  test("runs the handle from the butt along +Z and folds the blade wholly inside it, back from the pivot", (): void => {
    const { built, blade, handle, mass, pivot } = knife();
    const held = archetypeExtent(built, "z", ["handle"]);
    const folded = archetypeExtent(built, "z", ["blade"]);
    assert.ok(Math.abs(held.low) <= 1e-12 && Math.abs(held.high - handle) <= 1e-12, "the handle's length from the butt");
    assert.ok(pivot > held.low && pivot < held.high, "the pivot within the handle");
    assert.ok(Math.abs(folded.high - pivot) <= 1e-12, "the blade's root at the pivot");
    assert.ok(Math.abs(folded.size - blade) <= 1e-12, "the blade's length");
    assert.ok(folded.low >= held.low, "the folded point inside the handle");
    assert.ok(Math.abs(built.body.mass - mass) <= 1e-12, "the stated mass");
  });

  test("hinges the blade half a turn about X at the pivot, its point and stud riding it", (): void => {
    const { built } = knife();
    const hinge = built.affordance("blade");
    assert.equal(hinge.kind, "hinge");
    assert.equal(hinge.travel, 180);
    assert.deepEqual(hinge.parts, ["blade"]);
    near(hinge.frame.translation, { x: 0, y: 0, z: hinge.frame.translation.z }, "the pivot on the handle's axis");
    near(AutoMovieGeometryQuaternion.rotateVector(hinge.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, "the hinge axis");
    assert.equal(built.affordance("point").rides, "blade");
    assert.equal(built.affordance("stud").rides, "blade");
  });

  test("opens the blade along +Z so its point lies the blade's length beyond the pivot", (): void => {
    const { built, blade, pivot } = knife();
    const open = requireArchetypeFixture(built.articulate({ blade: 180 }));
    near(open.affordance("point").frame.translation, { x: 0, y: 0, z: pivot + blade }, "the open point");
    const swung = archetypeExtent(open, "z", ["blade"]);
    assert.ok(Math.abs(swung.low - pivot) <= 1e-12, "the open blade starts at the pivot");
  });

  test("grips the handle's whole length from its underside at its middle", (): void => {
    const { built, handle } = knife();
    const grip = built.affordance("grip");
    const below = archetypeExtent(built, "y", ["handle"]).low;
    near(grip.frame.translation, { x: 0, y: below, z: handle / 2 }, "the grip");
    assert.equal(grip.grip, "power");
    assert.ok(grip.length !== undefined && Math.abs(grip.length - handle) <= 1e-12, "the handle's whole length");
    near(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, "taken from below");
  });
});
