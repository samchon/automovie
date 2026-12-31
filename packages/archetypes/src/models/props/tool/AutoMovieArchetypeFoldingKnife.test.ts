import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

/** The handle's parts, and a long narrow knife of an author's own sizes. */
const HANDLE = ["scaleLeft", "scaleRight", "spacer"] as const;
const OWN = {
  blade: 0.095,
  handle: 0.12,
  width: 0.026,
  thickness: 0.014,
  bladeThickness: 0.003,
  setback: 0.01,
  stud: 0.016,
  studRadius: 0.0025,
  mass: 0.13,
} as const satisfies AutoMovieArchetypeFoldingKnife.IParams;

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

describe("AutoMovieArchetypeFoldingKnife", (): void => {
  test("folds the blade into an open slot of the handle and turns it half round to its open point", (): void => {
    const declaration = AutoMovieArchetypeFoldingKnife.create(OWN);
    const { publication, model, reader } = prepareStationery(declaration, true);
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
    const hinge = stationerySite(model, "blade");
    const pivot: number = OWN.handle - OWN.setback;
    near(hinge.frame.translation, { x: 0, y: 0, z: pivot }, "the pivot on the handle's axis");
    near(
      AutoMovieGeometryQuaternion.rotateVector(hinge.frame.rotation, { x: 0, y: 1, z: 0 }),
      { x: 1, y: 0, z: 0 },
      "the hinge axis",
    );
    // The ground blade is published as its convex cells.
    assert.deepEqual(
      [...hinge.parts!].sort(),
      [...publishedParts({ compiler: archetypeFamilyCompiler, publication }, "blade"), "stud"].sort(),
    );

    const held = archetypeExtent(reader, "z", HANDLE);
    same(held.low, 0, "the butt");
    same(held.high, OWN.handle, "the handle's length from the butt");
    const folded = archetypeExtent(reader, "z", ["blade"]);
    same(folded.high, pivot, "the blade's root at the pivot");
    same(folded.size, OWN.blade, "the blade's length");
    same(model.properties!.mass, OWN.mass, "the stated mass");
    const across = archetypeExtent(reader, "x", ["blade"]);
    const left = archetypeExtent(reader, "x", ["scaleLeft"]);
    const right = archetypeExtent(reader, "x", ["scaleRight"]);
    same(across.size, OWN.bladeThickness, "the blade's thickness");
    same(left.high - right.low, OWN.thickness, "the handle's thickness");
    assert.ok(right.high < across.low && across.high < left.low, "the slot is wider than the blade");
    const depth = archetypeExtent(reader, "y", HANDLE);
    same(depth.size, OWN.width, "the handle's width");
    assert.ok(depth.high > archetypeExtent(reader, "y", ["blade"]).high, "the spine lies in the slot");
    const beside = { x: 0, z: pivot - 0.5 * OWN.blade };
    assert.equal(
      crossedFaces(declaration)(HANDLE, { ...beside, y: OWN.width }, { ...beside, y: -OWN.width }),
      2,
      "only the spacer below the slot",
    );
    const grip = stationerySite(model, "grip");
    near(grip.frame.translation, { x: 0, y: depth.low, z: OWN.handle / 2 }, "the grip");
    same(grip.length!, OWN.handle, "the handle's whole length");
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }),
      { x: 0, y: -1, z: 0 },
      "taken from below",
    );

    const site = (degrees: number, id: string): IAutoMovieVector3 =>
      stationerySite(
        requireArchetypeFixture(reader.read({ type: "pose", state: { blade: [degrees] } })),
        id,
      ).frame.translation;
    near(site(180, "tip"), { x: 0, y: 0, z: pivot + OWN.blade }, "the open point");
    near(
      site(90, "stud"),
      { x: 0, y: OWN.stud, z: pivot + 0.5 * model.dimensions.bladeWidth! },
      "the stud rides half round",
    );
  });

  test("reports a stud above the scales' hold", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeFoldingKnife.create({ ...OWN, studRadius: 0.0035 }),
      "The scales hold the pivot below the stud.",
    );
  });

  test("lifts the blade's point over its middle line by the shape's tip", (): void => {
    const declaration = AutoMovieArchetypeFoldingKnife.create({ ...OWN, shape: { tip: 0.5, blunt: 0.05 } });
    const { model } = prepareStationery(declaration);
    const crossed = crossedFaces(declaration);
    /** Across the folded blade just before its point, by half widths over its middle line. */
    const across = (over: number): number => {
      const at = {
        y: 0.5 * over * model.dimensions.bladeWidth!,
        z: OWN.handle - OWN.setback - OWN.blade + 1e-5,
      };
      return crossed(["blade"], { ...at, x: -0.01 }, { ...at, x: 0.01 });
    };
    assert.equal(across(0.5), 2, "the point");
    assert.equal(across(0), 0, "the middle line below it");
  });
});
