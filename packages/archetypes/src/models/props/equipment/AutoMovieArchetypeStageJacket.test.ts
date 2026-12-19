import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";

describe("AutoMovieArchetypeStageJacket", (): void => {
  test("hangs the body panels from the sleeve depth to the hem", (): void => {
    for (const seed of [0, 1, 2]) {
      const jacket = requireArchetypeFixture(
        AutoMovieArchetypeStageJacket.create({}, seed),
      );
      const { length, sleeveLength } = jacket.dimensions;
      assert.ok(length !== undefined && sleeveLength !== undefined);
      for (const id of ["back", "left-front", "right-front", "left-side", "right-side"]) {
        const extent = archetypeExtent(jacket, "y", [id]);
        assert.ok(Math.abs(extent.low + length) <= 1e-9, `${seed} ${id} hem`);
        assert.ok(
          Math.abs(extent.high + sleeveLength) <= 1e-9,
          `${seed} ${id} shoulder`,
        );
      }
      assert.deepEqual(inspectArchetypeModel(jacket), []);
    }
  });

  test("leaves each sleeve a clear sleeve width between its walls, ending at its exit", (): void => {
    const jacket = requireArchetypeFixture(
      AutoMovieArchetypeStageJacket.create({}, 3),
    );
    const { sleeveLength, sleeveWidth } = jacket.dimensions;
    assert.ok(sleeveLength !== undefined && sleeveWidth !== undefined);
    for (const side of ["left", "right"] as const) {
      const inner = archetypeExtent(jacket, "x", [`${side}-sleeve-inner`]);
      const outer = archetypeExtent(jacket, "x", [`${side}-sleeve-outer`]);
      const exit = jacket.affordance(
        side === "left" ? "leftSleeveExit" : "rightSleeveExit",
      );
      assert.ok(
        Math.abs(Math.abs(outer.low - inner.high) - sleeveWidth) <= 1e-9 ||
          Math.abs(inner.low - outer.high - sleeveWidth) <= 1e-9,
        `${side} sleeve width`,
      );
      assert.ok(Math.abs(exit.frame.translation.y + sleeveLength) <= 1e-9);
    }
  });

  test("runs the zip pull up the closure path by the zip's travel", (): void => {
    const jacket = requireArchetypeFixture(
      AutoMovieArchetypeStageJacket.create({}, 4),
    );
    const { zipTravel } = jacket.dimensions;
    assert.ok(zipTravel !== undefined);
    const zip = jacket.affordance("zip");
    assert.equal(zip.travel, zipTravel);
    const end = requireArchetypeFixture(jacket.articulate({ zip: zipTravel }));
    assert.ok(
      end.affordance("zip").frame.translation.y >
        zip.frame.translation.y,
    );
  });
});
