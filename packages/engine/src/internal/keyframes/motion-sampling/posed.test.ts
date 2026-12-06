import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { posed } from "./posed";

describe("posed", () => {
  test("lists each bone once in first-seen order with its last angles, unset axes at 0", () => {
    const result = posed({
      skeleton: "human",
      joints: [
        { bone: "head", flexion: 10, abduction: null, twist: null },
        { bone: "neck", flexion: null, abduction: 5, twist: 2 },
        { bone: "head", flexion: 20, abduction: null, twist: 3 },
      ],
      root: null,
    });
    assert.deepEqual(result.order, [BONE_INDEX.head, BONE_INDEX.neck]);
    assert.deepEqual(result.angles[BONE_INDEX.head], [20, 0, 3]);
    assert.deepEqual(result.angles[BONE_INDEX.neck], [0, 5, 2]);
    assert.equal(result.angles[BONE_INDEX.hips], undefined);
  });
});
