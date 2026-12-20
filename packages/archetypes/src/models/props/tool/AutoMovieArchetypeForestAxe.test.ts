import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResult } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

type Axe = Extract<ReturnType<typeof AutoMovieArchetypeForestAxe.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

/** Shagbark hickory's 800 kg/m^3 dried (The Wood Database), the handle's wood. */
const HICKORY: number = 800;

const drawn: (kind: "axe", seed: number) => Axe = archetypeDrawOnce(
  (_: "axe", seed: number): Axe => requireArchetypeFixture(AutoMovieArchetypeForestAxe.create({}, seed)),
);
const axe = (seed: number): Axe => drawn("axe", seed);

function edgeOf(tool: Axe): number {
  const width: number | undefined = tool.affordance("face").width;
  assert.ok(width !== undefined, "the face states its edge");
  return width;
}

describe("AutoMovieArchetypeForestAxe", (): void => {
  test("keeps Gränsfors Bruk's Scandinavian Forest Axe inside its cited bands over 200 seeds", (): void => {
    const source: string = "Gränsfors Bruk 430, The Axe Book and Knives and Tools";
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "axe length", minimum: 25 * AutoMovieArchetypeUnits.INCH, maximum: 0.65, source, measure: (tool: Axe): number => archetypeExtent(tool, "y").size },
          { name: "head length", minimum: 0.163, maximum: 0.163, source, measure: (tool: Axe): number => archetypeExtent(tool, "z").size },
          { name: "edge", minimum: 3.5 * AutoMovieArchetypeUnits.INCH, maximum: 0.09, source, measure: edgeOf },
          {
            name: "head mass",
            minimum: 0.9,
            maximum: 2 * AutoMovieArchetypeUnits.POUND,
            source,
            // From the balance: the head's centre is half the edge up, the handle's halfway between the edge and the top.
            measure: (tool: Axe): number => {
              const edge: number = edgeOf(tool);
              const handle: number = (edge + archetypeExtent(tool, "y").size) / 2;
              const centre: number | undefined = tool.body.centerOfMass?.y;
              assert.ok(centre !== undefined, "the axe states its centre of mass");
              return (tool.body.mass * (handle - centre)) / (handle - edge / 2);
            },
          },
          { name: "axe mass", minimum: 1.2, maximum: 1.2, source, measure: (tool: Axe): number => tool.body.mass },
        ],
        axe,
      ),
      [],
    );
  });

  test("sizes the handle by its hickory's mass, sets the poll flush with its back and the edge a head's length ahead facing +Z", (): void => {
    for (const seed of [0, 1, 2]) {
      const tool: Axe = axe(seed);
      const edge: number = edgeOf(tool);
      const length: number = archetypeExtent(tool, "y").size;
      const headMass: number | undefined = tool.dimensions.headMass;
      const headLength: number | undefined = tool.dimensions.headLength;
      assert.ok(headMass !== undefined && headLength !== undefined, `${seed}`);
      // Hickory over the handle above the head weighs the whole less the head.
      const diameter: number = Math.sqrt((4 * (tool.body.mass - headMass)) / (Math.PI * HICKORY * (length - edge)));
      const shaft = tool.affordance("shaft");
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-9, `${seed} handle diameter`);
      assert.ok(shaft.length !== undefined && Math.abs(shaft.length - (length - edge)) <= 1e-12, `${seed} the bare handle above the head`);
      assert.ok(Math.abs(archetypeExtent(tool, "z").low + diameter / 2) <= 1e-9, `${seed} poll flush with the handle's back`);
      const face = tool.affordance("face");
      assert.ok(Math.abs(face.frame.translation.z - (headLength - diameter / 2)) <= 1e-9, `${seed} edge ahead of the handle`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-9, `${seed} face along +Z`);
    }
  });

  test("takes a fixed head weight as given", (): void => {
    const tool: Axe = requireArchetypeFixture(AutoMovieArchetypeForestAxe.create({ headMass: 0.9 }, 5));
    assert.ok(Math.abs((tool.masses.head ?? Number.NaN) - 0.9) <= 1e-12);
  });
});
