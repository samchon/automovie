import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormEvaluate } from "./preparePhysicalDisturbanceFormEvaluate";

describe("preparePhysicalDisturbanceFormEvaluate", () => {
  const evaluate = preparePhysicalDisturbanceFormEvaluate(
    [
      { kind: "exp", start: 0, q: { x: 1, z: 0 }, r: { x: 0, z: 0 } },
      {
        kind: "poly",
        start: 1,
        a: [
          { x: 2, z: 0 },
          { x: 1, z: 0 },
          { x: 0, z: 0 },
          { x: 0, z: 0 },
        ],
      },
    ],
    3,
  );

  test("evaluates the piece in force at each time", () => {
    assert.deepEqual(evaluate(0.5), { position: { x: 1, z: 0 }, velocity: { x: 0, z: 0 } });
    assert.deepEqual(evaluate(1), { position: { x: 2, z: 0 }, velocity: { x: 1, z: 0 } });
    assert.deepEqual(evaluate(3), { position: { x: 4, z: 0 }, velocity: { x: 1, z: 0 } });
  });
});
