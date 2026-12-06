import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ROM_TOLERANCE } from "../../joint-rom/ROM_TOLERANCE";
import { curlChainContactResolution } from "./curlChainContactResolution";

describe("curlChainContactResolution", () => {
  test("scales the ROM tolerance by reach over lever", () => {
    assert.equal(curlChainContactResolution(2, 4), ROM_TOLERANCE / 2);
    assert.equal(curlChainContactResolution(3, 1), 3 * ROM_TOLERANCE);
  });
});
