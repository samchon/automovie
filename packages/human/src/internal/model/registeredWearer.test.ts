import assert from "node:assert/strict";

import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "@automovie/compiler";
import type { IAutoMovieDressing, IAutoMovieModelProducts } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("a body of a generator of the caller is dressed on the surface that this generator gives", () => {
  const surface: IAutoMovieModelProducts["wearer"] = {
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
    indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], joints: {},
  };
  // Its input would stand in `IAutoMovieGeneratorInputs`, which this package must not widen for itself.
  const generator: IAutoMovieCompilerGenerator = {
    products: { mannequin: ["wearer"] } as IAutoMovieCompilerGenerator["products"],
    install: () => () => ({ product: (() => ({ success: true, value: surface })) as never }),
  };
  const location = { file: "wearer.ts", line: 1, column: 1 };
  const dressing = {
    type: "dressing", id: "fit", location, layers: [], wearer: { type: "mannequin", id: "stand", location },
  } as unknown as IAutoMovieDressing;
  const compiler = new AutoMovieCompiler({ generators: [generator] });
  try {
    const worn = compiler.model.product(dressing, { type: "dressed" });
    if (!worn.success) assert.fail(JSON.stringify(worn.errors));
    assert.deepEqual(worn.value.body[0]!.positions, Array.from(surface.positions));
    const turned = compiler.model.product({ ...dressing, stance: [{ joint: "hip", channel: "flexion", value: 0.1 }] } as unknown as IAutoMovieDressing, { type: "wearer" });
    assert.ok(turned.success);
    assert.deepEqual(turned.value.positions, surface.positions);
    assert.deepEqual(turned.warnings?.map(({ segments }) => segments.at(-1)), ["stance"]);
  } finally {
    compiler.close();
  }
});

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
