import type { IAutoMovieFormationSlotMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationSlotSegment } from "./prepareFormationSlotSegment";

describe("prepareFormationSlotSegment", () => {
  const cue: IAutoMovieFormationSlotMotion = {
    id: "step-aside",
    formation: "unit",
    slots: [3],
    start: 2,
    end: 6,
    from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
    to: { present: false, offset: { x: 2, y: 0, z: -4 }, facingOffsetDeg: 90 },
    easing: "linear",
  };
  const held = prepareFormationSlotSegment(cue);

  test("spans the cue and retains its end state", () => {
    assert.equal(held.start, 2);
    assert.equal(held.end, 6);
    assert.deepEqual(held.retained, cue.to);
  });

  test("blends offset and facing by the eased share while keeping the start presence", () => {
    // Halfway through the 4 s cue.
    assert.deepEqual(held.read(4), {
      present: true,
      offset: { x: 1, y: 0, z: -2 },
      facingOffsetDeg: 45,
    });
  });
});
