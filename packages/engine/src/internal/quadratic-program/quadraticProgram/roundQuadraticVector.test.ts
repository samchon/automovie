import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { roundQuadraticVector } from "./roundQuadraticVector";

describe("roundQuadraticVector", () => {
  test("rounds each high and low pair into its entry", () => {
    const into: Float64Array = new Float64Array(2);
    roundQuadraticVector(Float64Array.of(0.5, 0.25, 3, -1), into);
    assert.deepEqual(Array.from(into), [0.75, 2]);
  });

  test("drops a low part below the high part's precision", () => {
    const into: Float64Array = new Float64Array(1);
    roundQuadraticVector(Float64Array.of(1, 2 ** -60), into);
    assert.equal(into[0], 1);
  });

  test("fills only the target's length", () => {
    const into: Float64Array = new Float64Array(1);
    roundQuadraticVector(Float64Array.of(1, 2, 30, 40), into);
    assert.deepEqual(Array.from(into), [3]);
  });
});
