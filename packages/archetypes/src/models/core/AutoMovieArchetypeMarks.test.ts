import { AutoMovieCompiler } from "@automovie/compiler";
import { OBSTACLE_INPUTS } from "../../executable/cases/internal/OBSTACLE_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCrowdBarrier } from "../architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeMarks } from "./AutoMovieArchetypeMarks";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function barrier() {
  return requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeCrowdBarrier.create({
    location: { file: "src/models/core/AutoMovieArchetypeMarks.test.ts", line: 14, column: 56 },
    ...OBSTACLE_INPUTS.crowdBarrier,
  }))).model;
}

describe("AutoMovieArchetypeMarks", (): void => {
  test("marks every affordance with an arrow grouped by its kind and placed in world space", (): void => {
    const model = barrier();
    const marks = AutoMovieArchetypeMarks.of("barrier", model.affordances);
    assert.ok(marks.length >= model.affordances.length);
    for (const affordance of model.affordances) {
      const own = marks.filter(
        ({ path }) => path === `barrier/affordance/${affordance.id}`,
      );
      assert.ok(own.length > 0, affordance.id);
      assert.ok(own.every(({ kind }) => kind === `affordance/${affordance.kind}`));
      const arrow = own.find(({ shape }) => shape.type === "arrows");
      assert.ok(arrow !== undefined && arrow.shape.type === "arrows");
      assert.ok(
        Math.abs(arrow!.shape.origins[0]! - affordance.frame.translation.x) <= 1e-9 &&
          Math.abs(arrow!.shape.origins[1]! - affordance.frame.translation.y) <= 1e-9 &&
          Math.abs(arrow!.shape.origins[2]! - affordance.frame.translation.z) <= 1e-9,
      );
    }
  });

  test("applies the model placement and custom arrow length to the marks", (): void => {
    const model = barrier();
    const marks = AutoMovieArchetypeMarks.of(
      "moved",
      model.affordances,
      {
        translation: { x: 5, y: 1, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      0.3,
    );
    const arrow = marks.find(({ shape }) => shape.type === "arrows")!;
    assert.ok(arrow.shape.type === "arrows");
    const site = model.affordances[0]!.frame.translation;
    assert.ok(Math.abs(arrow.shape.origins[0]! - (site.x + 5)) <= 1e-9);
    assert.ok(Math.abs(arrow.shape.origins[1]! - (site.y + 1)) <= 1e-9);
    assert.ok(Math.abs(arrow.shape.origins[2]! - (site.z + 2)) <= 1e-9);
    assert.ok(Math.abs(Math.hypot(arrow.shape.vectors[0]!, arrow.shape.vectors[1]!, arrow.shape.vectors[2]!) - 0.3) <= 1e-9);
  });
});
