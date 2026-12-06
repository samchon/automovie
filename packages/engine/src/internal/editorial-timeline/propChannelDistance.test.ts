import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { propChannelDistance } from "./propChannelDistance";

type Component = Parameters<typeof propChannelDistance>[0];

function distance(component: Component, left: number[], right: number[]) {
  const out = new AutoMovieEngineViolationCollector();
  const value = propChannelDistance(component, left, right, "$p", out);
  return { value, findings: out.items.map(({ path, expected }) => [path, expected]) };
}

const S: number = Math.SQRT1_2;

describe("propChannelDistance", (): void => {
  test("translation is the Euclidean distance", (): void => {
    assert.deepEqual(distance("translation", [0, 0, 1], [3, 4, 1]), { value: 5, findings: [] });
  });

  test("scale and morph weights take the largest component difference", (): void => {
    assert.deepEqual(distance("scale", [1, 1, 1], [1, 3, 0.5]), { value: 2, findings: [] });
    assert.deepEqual(distance("weights", [0.2, 0.9], [0.5, 0.4]), { value: 0.5, findings: [] });
  });

  test("morph samples of different target counts are refused", (): void => {
    assert.deepEqual(distance("weights", [0.2], [0.5, 0.4]), {
      value: undefined,
      findings: [["$p", "prop morph samples must have the same target count"]],
    });
  });

  test("rotation is the short arc, a quarter turn as π/2", (): void => {
    const { value } = distance("rotation", [0, 0, 0, 1], [0, 0, S, S]);
    assert.ok(Math.abs(value! - Math.PI / 2) < 1e-15);
  });

  test("a quaternion and its negation are the same attitude", (): void => {
    assert.deepEqual(distance("rotation", [0, 0, S, S], [-0, -0, -S, -S]), { value: 0, findings: [] });
  });

  test("a non-unit quaternion on either side is refused", (): void => {
    assert.deepEqual(distance("rotation", [0, 0, 0, 2], [0, 0, 0, 1]), {
      value: undefined,
      findings: [["$p", "outgoing prop rotation must be a unit quaternion, but its norm was 2"]],
    });
  });
});
