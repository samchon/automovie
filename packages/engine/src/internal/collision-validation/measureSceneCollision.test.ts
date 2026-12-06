import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureSceneCollision } from "./measureSceneCollision";

const box = (id: string, x: number): IAutoMovieSceneCollision.IPart => ({
  id,
  geometry: { kind: "envelope", bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } } },
});
const props: IAutoMovieSceneCollision.IProps = {
  // a and b overlap on X in [0.5, 1]; c starts beyond every other box's max X.
  parts: [box("c", 5), box("b", 0.5), box("a", 0)],
  seconds: 0.5,
  geometry: {
    contact: (): never => {
      throw new Error("envelope parts never reach the narrow phase");
    },
  },
  maxComparisons: 100,
};

describe("measureSceneCollision", (): void => {
  test("reports an overlapping envelope pair as a candidate and stops at the X frontier", (): void => {
    const result = measureSceneCollision(props);
    assert.deepEqual(result.findings, [
      { first: "a", second: "b", seconds: 0.5, basis: "envelope", status: "candidate", separation: null, point: null, allowance: null },
    ]);
    // Groups sorted a, b, c: (a,b) overlaps; (a,c) and (b,c) each spend one visit then break.
    assert.deepEqual(result.compared, { groups: 3, regions: 0, parts: 1, shapes: 0 });
    assert.equal(result.budgetExhausted, false);
  });

  test("carries an active allowance onto the candidate", (): void => {
    const result = measureSceneCollision({
      ...props,
      allowances: [{ first: "a", second: "b", startSeconds: 0, endSeconds: 1, maxPenetration: 0.1 }],
    });
    assert.equal(result.findings[0]?.allowance, 0.1);
  });

  test("spends the visit that identifies an excluded leaf pair", (): void => {
    const result = measureSceneCollision(props, new Map([["a", new Set(["b"])]]));
    assert.deepEqual(result.findings, []);
    assert.deepEqual(result.compared, { groups: 3, regions: 0, parts: 0, shapes: 0 });
  });

  test("marks the budget exhausted when a comparison cannot be paid", (): void => {
    const result = measureSceneCollision({ ...props, maxComparisons: 1 });
    assert.equal(result.budgetExhausted, true);
    assert.deepEqual(result.findings, []);
    assert.deepEqual(result.compared, { groups: 1, regions: 0, parts: 0, shapes: 0 });
  });

  test("lists unbounded parts and refuses a negative budget", (): void => {
    assert.deepEqual(measureSceneCollision({ ...props, parts: [{ id: "x", geometry: null }] }).unboundedParts, ["x"]);
    assert.throws(() => measureSceneCollision({ ...props, maxComparisons: -1 }));
  });
});
