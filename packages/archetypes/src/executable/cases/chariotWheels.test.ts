import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { CART_INPUTS } from "./internal/CART_INPUTS";
const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

/**
 * The diameter of the wheels of each of Carter's chariots from the tomb of
 * Tutankhamun, centimetres, the last column of the Griffith Institute's
 * transcription of Carter's notes, TAA i.3.8.17
 * (https://tutankhamun.griffith.ox.ac.uk/scientific-notes/taa-i38-chariots/taa-i3817).
 * The transcription collapses blank cells, so a column is read from its place;
 * the wheel is the last figure of every row.
 */
const WHEELS: Readonly<
  Record<Extract<AutoMovieArchetypeCart.Model, `carter${string}`>, number>
> = {
  carter120: 93,
  carter121: 94,
  carter122: 92,
  carter161: 97,
  carter332: 84,
  carter333: 80,
};

/**
 * Choosing each of the six chariots draws wheels as wide as Carter measured
 * them: a wheel stands as high as its diameter, so the larger chariots' wheels
 * stand higher in the compiled model.
 */
describe("a chariot of Carter's", (): void => {
  const heights: Record<string, number> = {};
  for (const [model, centimetres] of Object.entries(WHEELS) as [
    keyof typeof WHEELS,
    number,
  ][])
    test(`${model} has wheels ${centimetres} cm across`, (): void => {
      const chariot = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/chariotWheels.test.ts", line: 42, column: 32 },  kind: "chariot", ...CART_INPUTS.chariot, model }, 1)),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(chariot, { tables: ["extent"], sites: [] }),
      );
      const { min, max } = requireArchetypeFixture(reader.read({
        type: "extent",
        state: {},
        along: { x: 0, y: 1, z: 0 },
        parts: ["wheel-left"],
      }));
      const wheel = max - min;
      const floor = chariot.model.affordances.find((site) => site.id === "floor")!.frame;
      // A standing rider faces forwards on a level deck above the axle.
      assert.ok(Math.abs(Math.abs(floor.rotation.w) - 1) <= 1e-12, model);
      assert.ok(Math.abs(floor.translation.y - (wheel / 2 + 0.03)) <= 1e-12, model);
      assert.ok(Math.abs(floor.translation.z - chariot.model.dimensions.floorDepth! / 2) <= 1e-12, model);
      heights[model] = wheel;
      assert.ok(
        Math.abs(wheel - centimetres / 100) <= 0.005,
        `${wheel} m high, not ${centimetres / 100} m`,
      );
    });

  test("stands the wheels higher the wider Carter measured them", (): void => {
    const ranked = (Object.keys(WHEELS) as (keyof typeof WHEELS)[]).sort(
      (a, b) => WHEELS[a] - WHEELS[b],
    );
    for (let i = 1; i < ranked.length; i++)
      assert.ok(
        heights[ranked[i]!]! > heights[ranked[i - 1]!]!,
        `${ranked[i]} is not higher than ${ranked[i - 1]}`,
      );
  });
});
