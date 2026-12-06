import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipDurationFault } from "./clipDurationFault";

describe("clipDurationFault", (): void => {
  test("zero and positive durations have no fault", (): void => {
    assert.equal(clipDurationFault(0), null);
    assert.equal(clipDurationFault(2.5), null);
  });

  test("a negative duration is one range fault carrying the value", (): void => {
    assert.deepEqual(clipDurationFault(-1), {
      kind: "range",
      field: "duration",
      message: "duration must be non-negative, but was -1",
      value: -1,
    });
  });
});
