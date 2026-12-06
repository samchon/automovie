import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { createHullSegmentWorkspace } from "./createHullSegmentWorkspace";

describe("createHullSegmentWorkspace", () => {
  test("numbers four support slots and keeps every buffer separate", () => {
    const work = createHullSegmentWorkspace();
    assert.deepEqual(
      work.supports.map((support) => support.slot),
      [0, 1, 2, 3],
    );
    assert.notEqual(work.supports[0]!.w, work.supports[1]!.w);
    assert.notEqual(work.first, work.second);
    assert.deepEqual([work.first.size, work.face.size, work.edge.size], [0, 0, 0]);
    assert.notEqual(work.direction, work.ray);
  });
});
