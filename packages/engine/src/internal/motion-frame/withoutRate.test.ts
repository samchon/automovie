import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withoutRate } from "./withoutRate";

describe("withoutRate", () => {
  test("drops the analytic rate from a sample read and keeps every other mode", () => {
    assert.equal(withoutRate("sample"), "fixed");
    for (const mode of ["transform", "fixed", "center", "neighbor"] as const) assert.equal(withoutRate(mode), mode);
  });
});
