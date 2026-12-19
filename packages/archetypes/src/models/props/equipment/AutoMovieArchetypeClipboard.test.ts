import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResult } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";

type Clipboard = Extract<ReturnType<typeof AutoMovieArchetypeClipboard.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

/** Esselte's 56055 and 604037 clipboards: 232 by 349 mm, 3 mm thick, 168 to 190 g. */
const SOURCE: string = "Esselte 56055 and 604037";

describe("AutoMovieArchetypeClipboard", (): void => {
  test("draws a clipboard inside Esselte's size and weight over 200 seeds", (): void => {
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "width", minimum: 0.232, maximum: 0.232, source: SOURCE, measure: (board: Clipboard): number => archetypeExtent(board, "x").size },
          { name: "length", minimum: 0.349, maximum: 0.349, source: SOURCE, measure: (board: Clipboard): number => archetypeExtent(board, "z").size },
          // The grip's aperture is the board's thickness, read at the pinch.
          { name: "thickness", minimum: 0.003, maximum: 0.003, source: SOURCE, measure: (board: Clipboard): number => board.affordance("grip").aperture ?? 0 },
          { name: "mass", minimum: 0.168, maximum: 0.19, source: SOURCE, measure: (board: Clipboard): number => board.body.mass },
        ],
        (seed: number): Clipboard => requireArchetypeFixture(AutoMovieArchetypeClipboard.create({}, seed)),
      ),
      [],
    );
  });

  test("lies flat with its pinch across the far edge and its face on top", (): void => {
    for (const seed of [0, 1, 2]) {
      const board: Clipboard = requireArchetypeFixture(AutoMovieArchetypeClipboard.create({}, seed));
      const grip = board.affordance("grip");
      const height = archetypeExtent(board, "y");
      assert.ok(Math.abs(height.low) <= 1e-12, `${seed} on Y zero`);
      assert.ok(Math.abs(grip.frame.translation.z - archetypeExtent(board, "z").high) <= 1e-9, `${seed} the far edge`);
      assert.ok(Math.abs((grip.aperture ?? 0) - height.size) <= 1e-9, `${seed} through the board`);
      assert.ok(Math.abs((grip.length ?? 0) - archetypeExtent(board, "x").size) <= 1e-9, `${seed} across the edge`);
      assert.ok(Math.abs(board.affordance("face").frame.translation.y - height.high) <= 1e-9, `${seed} the face on top`);
    }
  });

  test("lays each model's face flat on the board, its top toward model -Z", (): void => {
    for (const model of ["56055", "604037"] satisfies NonNullable<AutoMovieArchetypeClipboard.IParams["model"]>[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(requireArchetypeFixture(AutoMovieArchetypeClipboard.create({ model }, seed)), "face", { x: 0, y: 0, z: -1 });
  });
});
