import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";

type Hammer = Extract<ReturnType<typeof AutoMovieArchetypeSledgehammer.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

/** Shagbark hickory's 800 kg/m^3 dried (The Wood Database), the handle's least wood. */
const HICKORY: number = 800;

const drawn: (kind: "sledgehammer", seed: number) => Hammer = archetypeDrawOnce(
  (_: "sledgehammer", seed: number): Hammer => requireArchetypeFixture(AutoMovieArchetypeSledgehammer.create({}, seed)),
);
const hammer = (seed: number): Hammer => drawn("sledgehammer", seed);

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeSledgehammer", (): void => {
  test("draws the measured length, head, head weight and whole weight across the stated bands over 200 seeds", (): void => {
    const B = AutoMovieArchetypeSledgehammer.BANDS;
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "length", minimum: B.length.minimum, maximum: B.length.maximum, source: B.length.source, measure: (tool: Hammer): number => archetypeExtent(tool, "y").high },
          { name: "head", minimum: B.head.minimum, maximum: B.head.maximum, source: B.head.source, measure: (tool: Hammer): number => archetypeExtent(tool, "z", ["head"]).size },
          { name: "head mass", minimum: B.headMass.minimum, maximum: B.headMass.maximum, source: B.headMass.source, measure: (tool: Hammer): number => tool.masses.head ?? Number.NaN },
          { name: "mass", minimum: B.mass.minimum, maximum: B.mass.maximum, source: B.mass.source, measure: (tool: Hammer): number => tool.body.mass },
        ],
        hammer,
      ),
      [],
    );
  });

  test("weighs the handle at least a hickory bar of its own volume, refusing a fixed whole lighter than that and the head", (): void => {
    for (let seed: number = 0; seed < archetypeBandSweep.SEEDS; ++seed) {
      const tool: Hammer = hammer(seed);
      const handle = { x: archetypeExtent(tool, "x", ["handle"]), y: archetypeExtent(tool, "y", ["handle"]) };
      const least: number = HICKORY * Math.PI * (handle.x.size / 2) ** 2 * handle.y.size;
      assert.ok((tool.masses.handle ?? Number.NaN) >= least - 1e-12, `seed ${seed}: ${tool.masses.handle} under ${least}`);
    }
    assertArchetypeRefused(AutoMovieArchetypeSledgehammer.create({ length: 0.9, headMass: 4.5, mass: 4.6 }), { axis: "mass, headMass, length" });
    assert.doesNotThrow((): unknown => requireArchetypeFixture(AutoMovieArchetypeSledgehammer.create({ length: 0.9, headMass: 4.5, mass: 5.5 })));
  });

  test("strikes with the head's whole +Z face at its middle and holds the handle above the head in two hands", (): void => {
    const tool: Hammer = requireArchetypeFixture(AutoMovieArchetypeSledgehammer.create({ length: 0.9, head: 0.2 }, 1));
    const head = { x: archetypeExtent(tool, "x", ["head"]), y: archetypeExtent(tool, "y", ["head"]), z: archetypeExtent(tool, "z", ["head"]) };
    const face = tool.affordance("face");
    near(face.frame.translation, { x: 0, y: (head.y.low + head.y.high) / 2, z: head.z.high }, "the striking face's middle");
    assert.ok(Math.abs(head.z.size - 0.2) <= 1e-12, "the given head");
    near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, "out along +Z");
    near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, "+X up");
    assert.ok(face.width !== undefined && Math.abs(face.width - head.x.size) <= 1e-12, "across the whole face");
    const shaft = tool.affordance("shaft");
    assert.equal(shaft.grip, "two-hand");
    near(shaft.frame.translation, { x: 0, y: (head.y.high + 0.9) / 2, z: 0 }, "the handle's middle");
    assert.ok(shaft.length !== undefined && Math.abs(shaft.length - (0.9 - head.y.high)) <= 1e-12, "the handle above the head");
    assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - archetypeExtent(tool, "x", ["handle"]).size) <= 1e-12, "round the handle");
  });

  test("draws a pickaxe's pick head striking with a point narrower than the head at its forward end", (): void => {
    const pick: Hammer = requireArchetypeFixture(AutoMovieArchetypeSledgehammer.create({ kind: "pickaxe" }, 1));
    const head = { x: archetypeExtent(pick, "x", ["head"]), y: archetypeExtent(pick, "y", ["head"]), z: archetypeExtent(pick, "z", ["head"]) };
    const face = pick.affordance("face");
    near(face.frame.translation, { x: 0, y: (head.y.low + head.y.high) / 2, z: head.z.high }, "the point");
    assert.ok(face.width !== undefined && face.width < head.x.size, "a point narrower than the head");
  });
});
