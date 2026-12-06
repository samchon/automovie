import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanAuditSampleTimes } from "./readHumanAuditSampleTimes";

describe("readHumanAuditSampleTimes", () => {
  test("lists the start, every tick and an end on the grid once", () => {
    assert.deepEqual(readHumanAuditSampleTimes(1, 2, 4), [1, 1.25, 1.5, 1.75, 2]);
    assert.deepEqual(readHumanAuditSampleTimes(0, 1, 4), [0, 0.25, 0.5, 0.75, 1]);
  });

  test("appends an end that falls between ticks", () => {
    assert.deepEqual(readHumanAuditSampleTimes(0, 0.5, 3), [0, 1 / 3, 0.5]);
    assert.deepEqual(readHumanAuditSampleTimes(0, 0.9, 4), [0, 0.25, 0.5, 0.75, 0.9]);
  });

  test("reads a span of no length once", () => {
    assert.deepEqual(readHumanAuditSampleTimes(2, 2, 4), [2]);
  });

  test("refuses a rate that is not positive and a reversed span", () => {
    assert.throws(() => readHumanAuditSampleTimes(0, 1, 0));
    assert.throws(() => readHumanAuditSampleTimes(0, 1, -2));
    assert.throws(() => readHumanAuditSampleTimes(1, 0, 4));
  });
});
