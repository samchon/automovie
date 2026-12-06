import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centimetreQuadrupedMeasures } from "./centimetreQuadrupedMeasures";

describe("centimetreQuadrupedMeasures", (): void => {
  test("reads centimetres as hundredths of a metre", (): void => {
    assert.deepEqual(centimetreQuadrupedMeasures({ withers: 150, girth: 200 }), {
      withersHeight: 1.5,
      girth: 2,
    });
    assert.deepEqual(centimetreQuadrupedMeasures({ withers: 50, girth: 25 }), {
      withersHeight: 0.5,
      girth: 0.25,
    });
  });
});
