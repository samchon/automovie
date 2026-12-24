import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieDressing } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("an inline Human supplies one neutral surface without rigging for measurements and empty dressing", () => {
  const executions: string[] = [];
  const evictions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe: (event) => {
      if (event.type === "execute") executions.push(event.name);
      if (event.type === "evict") evictions.push(event.name);
    },
  });
  const location = { file: "wearer.ts", line: 1, column: 1 };
  const dressing = {
    type: "dressing", id: "fit", location, layers: [],
    wearer: { type: "human", id: "body", location, parameters: HUMAN_TEST_PEOPLE.averageMan.params },
  } satisfies IAutoMovieDressing;
  try {
    const taken = compiler.model.product(dressing, { type: "garmentMeasurements" });
    if (!taken.success) assert.fail(JSON.stringify(taken.errors));
    const neutral = compiler.model.product(dressing, { type: "wearer" });
    if (!neutral.success) assert.fail(JSON.stringify(neutral.errors));
    const result = compiler.model.product(dressing, { type: "dressed" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(neutral.value.indices.length > 0);
    assert.ok(neutral.value.joints.leftUpperLeg && neutral.value.joints.rightUpperLeg);
    assert.equal(result.value.layers.length, 0);
    const work = JSON.stringify({ executions, evictions });
    assert.equal(executions.filter((name) => name === "human.skin").length, 0, work);
    assert.equal(executions.filter((name) => name === "human.skinSurface").length, 1, work);
    assert.equal(executions.filter((name) => name === "human.skinWearer").length, 1, work);
  } finally {
    compiler.close();
  }
});
