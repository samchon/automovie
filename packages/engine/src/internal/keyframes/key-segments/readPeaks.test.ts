import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISpan } from "./ISpan";
import { readPeaks } from "./readPeaks";

describe("readPeaks", () => {
  test("reads each span's peak by index and nothing outside the spans", () => {
    const span = (peak: number | undefined): ISpan => ({ stop: false, lanes: [], hulls: [], speedBound: 0, peak });
    const read = readPeaks([span(2), span(undefined), span(0)]);
    assert.deepEqual([0, 1, 2, 3, -1].map(read), [2, undefined, 0, undefined, undefined]);
  });
});
