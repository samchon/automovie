import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";

type Rake = Extract<ReturnType<typeof AutoMovieArchetypeRake.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeRake", (): void => {
  test("draws the measured length, head width and weight across the rake's stated bands over 200 seeds", (): void => {
    const { length, width, mass } = AutoMovieArchetypeRake.BANDS;
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "length", minimum: length.minimum, maximum: length.maximum, source: length.source, measure: (rake: Rake): number => archetypeExtent(rake, "y").high },
          { name: "width", minimum: width.minimum, maximum: width.maximum, source: width.source, measure: (rake: Rake): number => archetypeExtent(rake, "x", ["head"]).size },
          { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, measure: (rake: Rake): number => rake.body.mass },
        ],
        (seed: number): Rake => requireArchetypeFixture(AutoMovieArchetypeRake.create({}, seed)),
      ),
      [],
    );
  });

  test("works the ground with the tines' far line along +Z across the head's width", (): void => {
    for (const seed of [0, 1, 2]) {
      const rake: Rake = requireArchetypeFixture(AutoMovieArchetypeRake.create({}, seed));
      const face = rake.affordance("face");
      assert.ok(Math.abs(face.frame.translation.z - archetypeExtent(rake, "z", ["tines"]).high) <= 1e-12, `${seed} at the tines' far line`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, `${seed} out along +Z`);
      near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, `${seed} +X up`);
      assert.ok(face.width !== undefined && Math.abs(face.width - archetypeExtent(rake, "x", ["head"]).size) <= 1e-12, `${seed} across the head`);
    }
  });

  test("holds the handle above the head in two hands round its own thickness", (): void => {
    for (const kind of ["rake", "hoe"] as const) {
      const rake: Rake = requireArchetypeFixture(AutoMovieArchetypeRake.create({ kind }, 1));
      const shaft = rake.affordance("shaft");
      const handle = archetypeExtent(rake, "y", ["handle"]);
      assert.equal(shaft.grip, "two-hand");
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - archetypeExtent(rake, "x", ["handle"]).size) <= 1e-12, `${kind} round the handle`);
      assert.ok(shaft.length !== undefined && Math.abs(shaft.length - handle.size) <= 1e-12, `${kind} the handle above the head`);
      assert.ok(Math.abs(handle.low - archetypeExtent(rake, "y", ["head"]).high) <= 1e-12, `${kind} from the head's top`);
    }
  });

  test("stands a hoe on its blade's lower edge, the blade reaching below the head and topping out with it", (): void => {
    const hoe: Rake = requireArchetypeFixture(AutoMovieArchetypeRake.create({ kind: "hoe" }, 1));
    const head = archetypeExtent(hoe, "y", ["head"]);
    const blade = archetypeExtent(hoe, "y", ["tines"]);
    assert.ok(Math.abs(archetypeExtent(hoe, "y").low) <= 1e-12 && Math.abs(blade.low) <= 1e-12, "the blade's edge on the ground");
    assert.ok(head.low > blade.low, "the head stands above the ground");
    assert.ok(Math.abs(blade.high - head.high) <= 1e-12, "the blade tops out with the head");
  });
});
