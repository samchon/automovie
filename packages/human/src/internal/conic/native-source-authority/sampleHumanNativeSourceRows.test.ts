import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sampleHumanNativeSourceRows } from "./sampleHumanNativeSourceRows";

describe("sampleHumanNativeSourceRows", () => {
  test("borrows an unrefined grid and retains requested rows and material breaks", () => {
    const requested = [4, 0, 2];
    assert.equal(
      sampleHumanNativeSourceRows(undefined, requested, [0, 4]),
      requested,
    );
    assert.deepEqual(
      sampleHumanNativeSourceRows(
        { maximumSpeed: 2, materialBreaks: [1] },
        requested,
        [0, 4],
      ),
      [0, 0.5, 1, 1.5, 2, 3, 4],
    );
    assert.deepEqual(requested, [4, 0, 2]);
  });

  test("refuses invalid material bounds, breaks and requests", () => {
    assert.throws(
      () =>
        sampleHumanNativeSourceRows(
          { maximumSpeed: 0, materialBreaks: [] },
          [0, 4],
          [0, 4],
        ),
      /sampling bound/,
    );
    assert.throws(
      () =>
        sampleHumanNativeSourceRows(
          { maximumSpeed: 2, materialBreaks: [1, 1] },
          [0, 4],
          [0, 4],
        ),
      /sampling bound/,
    );
    assert.throws(
      () =>
        sampleHumanNativeSourceRows(
          { maximumSpeed: 2, materialBreaks: [] },
          [0, 5],
          [0, 4],
        ),
      /leaves its material domain/,
    );
  });

  test("splits a span with an interior double and refuses a span with none", () => {
    const metadata = { maximumSpeed: 2, materialBreaks: [] };
    const middle = 1 + Number.EPSILON;
    const last = 1 + 2 * Number.EPSILON;
    assert.deepEqual(
      sampleHumanNativeSourceRows(metadata, [1, last], [1, last]),
      [1, middle, last],
    );
    assert.throws(
      () => sampleHumanNativeSourceRows(metadata, [1, middle], [1, middle]),
      /row\/speed is not representable/,
    );
  });
});
