import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

describe("a barbell", (): void => {
  test("keeps its mass and its shaft between the collars at every grip", (): void => {
    for (const grip of [0.6, 1.07, 1.2]) {
      const barbell = requireArchetypeFixture(
        AutoMovieArchetypeBarbell.create({ kind: "mens", grip, load: 20 }),
      );
      assert.ok(Math.abs(barbell.body.mass - 60) < 1e-9, `mass at ${grip}`);
      const [low, high] = spanArchetypeParts(
        barbell,
        barbell.parts
          .map(({ id }) => id)
          .filter((id) => id.startsWith("shaft")),
        readArchetypeDirection(barbell, "x"),
      );
      const half: number = AutoMovieArchetypeBarbell.BETWEEN / 2;
      assert.ok(Math.abs(low + half) < 1e-9, `right end ${low} at ${grip}`);
      assert.ok(Math.abs(high - half) < 1e-9, `left end ${high} at ${grip}`);
      for (const [id, x] of [
        ["gripLeft", grip / 2],
        ["gripRight", -grip / 2],
      ] as const)
        assert.ok(
          Math.abs(barbell.affordance(id).frame.translation.x - x) < 1e-9,
          `${id} at ${grip}`,
        );
    }
  });
});
