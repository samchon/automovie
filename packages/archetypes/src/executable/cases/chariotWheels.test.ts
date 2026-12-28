import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";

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
 * them: a wheel stands as high as its diameter.
 */
describe("a chariot of Carter's", (): void => {
  for (const [model, centimetres] of Object.entries(WHEELS) as [
    keyof typeof WHEELS,
    number,
  ][])
    test(`${model} has wheels ${centimetres} cm across`, (): void => {
      const fixture = openPartFixture({
        chariot: AutoMovieArchetypeCart.part({ kind: "chariot", ...CART_INPUTS.chariot, model }),
      });
      try {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "chariot" },
            { type: "affordances" },
          ),
        );
        const mark0 = fixture.port("chariot", "leftSpinMark").at;
        const mark180 = fixture.port("chariot", "leftSpinMark", { leftSpin: 180 }).at;
        const wheel = mark0[2] - mark180[2];
        const floor = affordances.find((site) => site.id === "inside")!;
        // A standing rider faces forwards on a level deck above the axle.
        assert.ok(Math.abs(Math.abs(floor.frame.rotation.w) - 1) <= 1e-12, model);
        assert.ok(Math.abs(floor.frame.translation.y - (wheel / 2 + 0.03)) <= 1e-12, model);
        assert.ok(Math.abs(floor.frame.translation.z - floor.depth! / 2) <= 1e-12, model);
        assert.ok(
          Math.abs(wheel - centimetres / 100) <= 0.005,
          `${wheel} m high, not ${centimetres / 100} m`,
        );
      } finally {
        fixture.close();
      }
    });
});
