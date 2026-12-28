import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

describe("AutoMovieArchetypeBarrel", (): void => {
  test("keeps the weight of a drum in its wall and adds fixed contents mass", (): void => {
    const fixture = openPartFixture({
      empty: AutoMovieArchetypeBarrel.part({
        kind: "steelDrum",
        diameter: 0.58,
        height: 0.88,
        mass: 18,
        wall: 0.001,
      }),
      full: AutoMovieArchetypeBarrel.part({
        kind: "steelDrum",
        diameter: 0.58,
        height: 0.88,
        mass: 18,
        wall: 0.001,
        contents: { mass: 200 },
      }),
    });
    try {
      const empty = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "empty" },
          { type: "properties" },
        ),
      );
      const full = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "full" },
          { type: "properties" },
        ),
      );
      assert.ok(empty !== null && full !== null);
      // A thin cylinder with two heads about its axis: wall m r^2, each head m r^2 / 2.
      const side = 0.88 * 2 * 0.29;
      const heads = 2 * 0.29 * 0.29;
      const shell = (18 * 0.29 * 0.29 * (side + heads / 2)) / (side + heads);
      assert.ok(Math.abs(empty.inertia.yy - shell) <= 0.02 * shell, `${empty.inertia.yy} ${shell}`);
      assert.ok(Math.abs(full.mass - 218) <= 1e-6);
      assert.ok(full.inertia.yy > empty.inertia.yy);
    } finally {
      fixture.close();
    }
  });

  // Pipeline Packaging's drawings, each with its own height and weight.
  test.each([
    ["DWG20459", 34.75, 38.4],
    ["DWG20443", 35.25, 43],
  ] as const)("builds the steel drum of %s", (model, inches, pounds): void => {
    readPart(AutoMovieArchetypeBarrel.part({ kind: "steelDrum", model }), (drum) => {
      const half = (22.5 * INCH) / 2;
      drum.spans([-half, 0, -half], [half, inches * INCH, half]);
      assert.ok(Math.abs(drum.weigh().mass - pounds * POUND) <= 1e-6);
    });
  });
});
