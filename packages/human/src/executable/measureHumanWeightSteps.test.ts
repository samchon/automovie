import type { IAutoMovieMeshSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureHumanWeightSteps } from "./measureHumanWeightSteps";

/** A right triangle with legs of 2 mm and 10 mm. */
const TRIANGLE: { positions: number[]; indices: number[] } = {
  positions: [0, 0, 0, 0.002, 0, 0, 0, 0.01, 0],
  indices: [0, 1, 2],
};

function skin(rows: readonly (readonly [number, number, number])[]): IAutoMovieMeshSkin {
  return {
    joints: ["hips", "spine", "chest"],
    boneIndices: rows.flatMap(() => [0, 1, 2, 0]),
    weights: rows.flatMap((row) => [...row, 0]),
    method: "linear",
  };
}

describe("measureHumanWeightSteps", () => {
  test("reports the edge on which a weight passes over the shortest length", () => {
    const steps = measureHumanWeightSteps({
      ...TRIANGLE, skin: skin([[1, 0, 0], [0.5, 0.5, 0], [0, 1, 0]]),
    });
    assert.equal(steps.length, 1);
    const [step] = steps;
    assert.deepEqual(step!.joints, ["hips", "spine"]);
    assert.ok(Math.abs(step!.moved - 0.5) < 1e-12);
    assert.ok(Math.abs(step!.length - 2) < 1e-9);
    assert.ok(Math.abs(step!.slope - 0.25) < 1e-9);
    assert.ok(Math.abs(step!.position[0] - 0.001) < 1e-12);
  });

  test("keeps one edge per pair of joints, steepest first", () => {
    const steps = measureHumanWeightSteps({
      ...TRIANGLE, skin: skin([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
    });
    assert.deepEqual(steps.map(({ joints }) => joints), [
      ["hips", "spine"], ["hips", "chest"], ["spine", "chest"],
    ]);
    assert.ok(steps.every(({ slope }, i) => i === 0 || steps[i - 1]!.slope >= slope));
  });

  test("reports nothing on a rigid skin or on an edge without length", () => {
    assert.deepEqual(measureHumanWeightSteps({
      ...TRIANGLE, skin: skin([[0.4, 0.6, 0], [0.4, 0.6, 0], [0.4, 0.6, 0]]),
    }), []);
    assert.deepEqual(measureHumanWeightSteps({
      positions: new Array<number>(9).fill(1), indices: [0, 1, 2],
      skin: skin([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
    }), []);
  });
});
