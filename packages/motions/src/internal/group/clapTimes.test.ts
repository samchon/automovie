import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { clapTimes } from "./clapTimes";

describe("clapTimes", () => {
  test("emits one clap per beat in the half-open window even at bar boundaries", () => {
    assert.deepEqual(clapTimes(2, 4.5, 2), [2, 2.5, 3, 3.5, 4]);
    assert.deepEqual(clapTimes(2, 4.625, 2), [2, 2.5, 3, 3.5, 4, 4.5]);
  });

  test("emits no claps if the first beat lands at or after the end", () => {
    assert.deepEqual(clapTimes(3, 3, 2), []);
    assert.deepEqual(clapTimes(4, 3, 2), []);
  });
});
