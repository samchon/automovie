import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePetBowl as PetBowl } from "./AutoMovieArchetypePetBowl";

test("stands a bowl and a scoop of pet food", () => {
  assertObjectPart(PetBowl.part(), { kg: 0.45, size: [0.24, 0.075, 0.24] });
  assertMatterMass(PetBowl.part({ height: 0.075 }), 0.45);
  // The scoop's handle goes on from the rim of its cup.
  assertObjectPart(PetBowl.part({ kind: "foodScoop" }), { kg: 0.06, size: [0.11, 0.07, 0.11 + 0.11] });
});

test("holds a scoop by its handle and a bowl by its rim", () =>
  readObjects({ bowl: PetBowl.part(), scoop: PetBowl.part({ kind: "foodScoop" }) }, ({ site }) => {
    assertTriple(site("scoop", "grip").at, [0, 0.064, 0.055 + 0.055], "handle");
    assertTriple(site("scoop", "grip").along, [0, 0, 1], "way of the handle");
    assertTriple(site("scoop", "cup").at, [0, 0.004, 0], "floor of the cup");
    assertTriple(site("bowl", "inside").at, [0, 0.008 + 0.012, 0], "floor of the bowl");
    assertTriple(site("bowl", "rimGrip").at, [0, 0.075, 0], "rim");
  }));

test("weighs a bag alone and lets its food fall over the front", () => {
  const stream = { flow: 2e-5, speed: 0.3, falls: 0.2 };
  // The place of a stream has a small box, which no picture shows, so the size is read without it.
  assertObjectPart(PetBowl.part({ kind: "foodBag" }), { kg: 0.05, size: [0.17, 0.28, 0.075] });
  assertObjectPart(PetBowl.part({ kind: "foodBag", stream }), { kg: 0.05 });
  readObjects({ bag: PetBowl.part({ kind: "foodBag", stream }) }, ({ site, compiler }) => {
    assertTriple(site("bag", "foodTop").at, [0, 0.161, 0], "level of the food");
    assertTriple(site("bag", "mouth").at, [0, 0.28, 0.037], "front edge");
    const { parts, outputs = [] } = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "bag" },
        { type: "scene" },
      ),
    );
    const [food] = outputs.flatMap(({ to }) => (to.type === "fill" ? [to] : []));
    // Food of 400 kg/m3 stands 160 mm high between the films, of 279 mm at the most.
    assert.ok(food !== undefined && Math.abs(food.share - 160 / 279) <= 1e-9);
    assert.deepEqual([food.density, food.repose], [400, 35]);
    const room = parts.find(({ id }) => id === food.part)!.geometry;
    assert.ok(room.type === "primitive" && room.shape.type === "box");
    const { width, height, depth } = room.shape;
    assertTriple([width, height, depth], [0.168, 0.279, 0.073], "room between the films");
  });
});
