import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
import { assertArchetypeSurface } from "../test/archetypes/assertArchetypeSurface";
import { createLaptopArchetype } from "./createLaptopArchetype";

/** Roundoff of the lid's rigid rotation over sub-metre distances. */
const POSITION: number = 1e-9;

describe("createLaptopArchetype", (): void => {
  test("lays each model's screen on the lid, reading from hinge to top", (): void => {
    for (const model of ["air13", "air15"] satisfies ("air13" | "air15")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          requireArchetypeFixture(createLaptopArchetype({ model }, seed)),
          "screen",
          "upright",
        );
  });

  test("closes the lid onto the keys at the hinge's full travel and no further", (): void => {
    const open = requireArchetypeFixture(
      createLaptopArchetype({ model: "air13" }),
    );
    const travel: number = open.affordance("hinge").travel!;
    const closed = requireArchetypeFixture(open.articulate({ hinge: travel }));
    // The air13 model fixes every laptop dimension.
    const height: number = open.dimensions.height!;
    assert.ok(
      vclose(
        closed.affordance("screen").frame.translation,
        { x: 0, y: height, z: 0 },
        POSITION,
      ),
      "screen on the deck",
    );
    assert.ok(
      Math.abs(
        closed.affordance("lid").frame.translation.z -
          open.dimensions.depth! / 2,
      ) <= POSITION,
      "grasp at the front edge",
    );
    assert.deepEqual(
      closed.affordance("homeRow").frame,
      open.affordance("homeRow").frame,
    );
    assertArchetypeRefused(open.articulate({ hinge: travel + 1 }), {});
  });
});
