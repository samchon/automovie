import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClosestSegment } from "./prepareClosestSegment";

describe("prepareClosestSegment", () => {
  test("keeps the start and spans to the end", () => {
    const start = { x: 1, y: -2, z: 0.5 };
    const prepared = prepareClosestSegment(start, { x: 4, y: 2, z: 0.5 });
    assert.equal(prepared.start, start);
    assert.deepEqual(prepared.span, { x: 3, y: 4, z: 0 });
  });
});
