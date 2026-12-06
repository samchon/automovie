import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { walkLegHeelRoom } from "./walkLegHeelRoom";

describe("walkLegHeelRoom", () => {
  test("keeps the dorsal limit less the ankle's margin, the shank's lean and the pitch", () => {
    // A 20 degree dorsal limit keeps 18 degrees past the 2 degree margin; a
    // 10 degree lean and a flat foot leave 8.
    assert.equal(walkLegHeelRoom(10, 0, 20), 8);
    // Each degree of heel rise (negative pitch) gives one degree back.
    assert.equal(walkLegHeelRoom(10, -5, 20), 13);
    // A lean past the limit leaves none, then less than none.
    assert.equal(walkLegHeelRoom(18, 0, 20), 0);
    assert.equal(walkLegHeelRoom(25, 0, 20), -7);
  });

  test("trades lean against pitch one for one", () => {
    for (const lean of [-5, 0, 12.5]) {
      assert.equal(
        walkLegHeelRoom(lean + 3, -3, 15),
        walkLegHeelRoom(lean, 0, 15),
      );
    }
  });
});
