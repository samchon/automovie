import assert from "node:assert/strict";
import { AutoMovieCoreTransform } from "@automovie/core";
import { describe, test } from "vitest";
import { createTorchArchetype } from "./createTorchArchetype";
import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createTorchArchetype models", (): void => {
  /** Maglite's two torches read. */
  const MAGLITE: string = "Maglite 2-Cell and 3-Cell D LED";

  test("draws one of Maglite's two torches whole for every seed", (): void => {
    type Sample = NonNullable<ReturnType<typeof createTorchArchetype>["value"]>;
    assert.deepEqual(
      archetypeBandSweep.measure([
        { name: "torch length", minimum: 0.254, maximum: 0.313, source: MAGLITE, measure: (sample: Sample): number => archetypeExtent(sample, "y").size },
        { name: "torch mass", minimum: 0.674, maximum: 0.856, source: MAGLITE, measure: (sample: Sample): number => sample.body.mass },
      ], (seed: number): Sample => requireArchetypeFixture(createTorchArchetype({}, seed))),
      [],
    );
  });

  test("shines each model up its length from the head's top and grips it along the barrel below", (): void => {
    for (const [model, length, mass] of [
      ["twoCellD", 0.254, 0.674],
      ["threeCellD", 0.313, 0.856],
    ] as const) {
      const torch = requireArchetypeFixture(createTorchArchetype({ model }));
      const grip = torch.affordance("grip");
      const lens = torch.affordance("lens");
      const head = archetypeExtent(torch, "y", ["head"]);
      assert.ok(Math.abs(archetypeExtent(torch, "y").size - length) <= 1e-9, `${model} length`);
      assert.ok(Math.abs(torch.body.mass - mass) <= 1e-9, `${model} mass`);
      assert.ok(Math.abs(archetypeExtent(torch, "x", ["head"]).size - 0.057) <= 1e-9, `${model} head`);
      assert.ok(Math.abs(lens.frame.translation.y - head.high) <= 1e-9, `${model} lens on the head's top`);
      assert.ok(Math.abs(AutoMovieCoreTransform.axis(lens.frame, "y").y - 1) <= 1e-12, `${model} beam up`);
      assert.ok(grip.frame.translation.y <= head.low, `${model} grip below the head`);
      assert.ok(Math.abs(Math.abs(AutoMovieCoreTransform.axis(grip.frame, "x").y) - 1) <= 1e-12, `${model} grip along the barrel`);
    }
  });
});
