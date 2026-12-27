import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";

const GRIP = 0.0095;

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

describe("AutoMovieArchetypeTableKnife", (): void => {
  test("rounds the tip from the edge to the back and thins the blade to its edge", (): void => {
    const [length, bladeWidth, bladeThickness] = [0.21, 0.02, 0.0015];
    const count = crossedFaces(
      AutoMovieArchetypeTableKnife.create({
        gripDiameter: GRIP, length, blade: 0.11, bladeWidth, bladeThickness, mass: 0.07,
      }),
    );
    /** Faces met from beside the blade's middle, by shares of its width from the tip and edge. */
    const across = (down: number, back: number, x: number): number => {
      const y: number = length - down * bladeWidth;
      const z: number = (0.5 - back) * bladeWidth;
      return count(["blade"], { x, y, z }, { x: 0.01, y, z });
    };
    assert.ok(across(1.5, 0.1, -0.01) >= 2, "the edge runs straight below the tip");
    assert.equal(across(0.1, 0.1, -0.01), 0, "the edge has curved away at the tip");
    assert.ok(across(0.1, 0.9, -0.01) >= 2, "the back runs on to the tip");
    // A quarter of the back's thickness off the middle lies in the back only.
    assert.equal(across(2, 0.9, 0.25 * bladeThickness), 1, "a ray from inside the back leaves it once");
    assert.equal(across(2, 0.1, 0.25 * bladeThickness), 0, "it starts beside the thin edge");
  });

  test("draws a read knife whole, its cutting edge on the +Z side over the blade's length", (): void => {
    // Robert Welch's Malvern table knife (johnlewis.com).
    const [length, blade, width] = [0.246, 0.12, 0.021];
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeTableKnife.create({ model: "robertWelch", gripDiameter: GRIP }),
    );
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, not ${expected}`);
    const drawn = archetypeExtent(reader, "y", ["blade"]);
    same(drawn.high, length, "length");
    same(drawn.size, blade, "blade");
    same(archetypeExtent(reader, "z", ["blade"]).size, width, "blade width");
    same(archetypeExtent(reader, "y", ["handle"]).high, length - blade, "handle");
    same(model.properties!.mass, 0.13, "weight");
    const face = stationerySite(model, "face");
    near(
      face.frame.translation,
      { x: 0, y: length - blade / 2, z: archetypeExtent(reader, "z", ["blade"]).high },
      "mid-blade",
    );
    const turned = (axis: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, axis);
    near(turned({ x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, "out along +Z");
    near(turned({ x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, "along the blade");
    same(face.length!, blade, "the blade's length");
  });
});
