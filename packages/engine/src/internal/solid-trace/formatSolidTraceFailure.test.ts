import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatSolidTraceFailure } from "./formatSolidTraceFailure";

describe("formatSolidTraceFailure", () => {
  test("appends the length walk's directions as JSON", () => {
    const directions = [{ sign: 1, steps: 2 }] as never;
    assert.equal(
      formatSolidTraceFailure("no meeting", directions),
      'no meeting | walkFailure={"stage":"length-walk","directions":[{"sign":1,"steps":2}]}',
    );
  });
});
