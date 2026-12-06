import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInfluences } from "./prepareInfluences";

describe("prepareInfluences", () => {
  test("groups four bone indices and weights per vertex", () => {
    const influences = prepareInfluences({
      joints: ["hips", "spine"],
      boneIndices: [0, 1, 0, 0, 1, 0, 0, 0],
      weights: [0.75, 0.25, 0, 0, 1, 0, 0, 0],
    });
    assert.equal(influences.length, 2);
    assert.deepEqual(influences[0], [
      { joint: 0, weight: 0.75 },
      { joint: 1, weight: 0.25 },
      { joint: 0, weight: 0 },
      { joint: 0, weight: 0 },
    ]);
    assert.deepEqual(influences[1]![0], { joint: 1, weight: 1 });
  });
});
