import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { subtractHumanAuditInterval } from "./subtractHumanAuditInterval";

describe("subtractHumanAuditInterval", () => {
  test("cuts an interior interval into the two pieces around it", () => {
    assert.deepEqual(
      subtractHumanAuditInterval([{ start: 0, end: 10 }], { start: 2, end: 5 }),
      [
        { start: 0, end: 2 },
        { start: 5, end: 10 },
      ],
    );
  });

  test("trims every piece the removed interval overlaps across a gap", () => {
    assert.deepEqual(
      subtractHumanAuditInterval(
        [
          { start: 0, end: 3 },
          { start: 6, end: 9 },
        ],
        { start: 2, end: 7 },
      ),
      [
        { start: 0, end: 2 },
        { start: 7, end: 9 },
      ],
    );
  });

  test("drops a covered piece and keeps a disjoint or end-touching one whole", () => {
    const piece = { start: 1, end: 2 };
    assert.deepEqual(subtractHumanAuditInterval([piece], { start: 0, end: 3 }), []);
    assert.deepEqual(subtractHumanAuditInterval([piece], { start: 4, end: 5 }), [piece]);
    assert.deepEqual(subtractHumanAuditInterval([piece], { start: 2, end: 3 }), [piece]);
    assert.deepEqual(subtractHumanAuditInterval([piece], { start: 0, end: 1 }), [piece]);
  });
});
