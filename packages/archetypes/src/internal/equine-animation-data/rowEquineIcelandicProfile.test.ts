import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rowEquineIcelandicProfile } from "./rowEquineIcelandicProfile";

describe("rowEquineIcelandicProfile", (): void => {
  test("converts the source's millisecond period, spread and stances to seconds", (): void => {
    assert.deepEqual(rowEquineIcelandicProfile(3.2, 640, 25, 310, 330), {
      speed: 3.2,
      stride: 0.64,
      deviation: 0.025,
      stance: 0.31,
      hindStance: 0.33,
    });
  });
});
