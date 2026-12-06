import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { furnishRoomCapacityError } from "./furnishRoomCapacityError";

describe("furnishRoomCapacityError", (): void => {
  test("offers the counts from one to those that fit when some groups fit", (): void => {
    const refusal = furnishRoomCapacityError("cafe", "tables", 12, 8);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.archetype, "cafe");
    assert.equal(refusal.axis, "tables");
    assert.equal(refusal.value, 12);
    assert.deepEqual(refusal.feasible, { kind: "range", minimum: 1, maximum: 8, unit: "" });
    assert.equal(refusal.reason, "cannot fit 12 groups (8 available)");
    assert.equal(refusal.fix, "widen the room, reduce the count to 8 or review the reserved areas");
  });

  test("offers no count and no reduction when not even one group fits", (): void => {
    const refusal = furnishRoomCapacityError("cafe", "tables", 2, 0);
    assert.deepEqual(refusal.feasible, { kind: "alternatives", values: [] });
    assert.equal(refusal.fix, "widen the room or review the reserved areas");
  });
});
