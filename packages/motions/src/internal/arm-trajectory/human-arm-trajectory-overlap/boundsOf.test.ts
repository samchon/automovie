import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { OWNERS } from "./OWNERS";
import { boundsOf } from "./boundsOf";
import { indexOf } from "./indexOf";

describe("boundsOf", () => {
  test("puts each segment's screening sphere where the segment's index reads it", () => {
    const bounds = {
      upper: { centre: { x: 0, y: -0.14, z: 0 }, radius: 0.16 },
      lower: { centre: { x: 0, y: -0.12, z: 0 }, radius: 0.13 },
      hand: { centre: { x: 0, y: -0.08, z: 0.01 }, radius: 0.1 },
    };
    const read = boundsOf({ bounds });
    for (const owner of OWNERS) assert.equal(read[indexOf(owner)], bounds[owner]);
    assert.equal(read.length, OWNERS.length);
  });
});
