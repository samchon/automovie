import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitUvs } from "./admitUvs";

const QUAD = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]] };

describe("admitUvs", () => {
  test("returns no UVs when neither field is given and the corner rows otherwise", () => {
    assert.deepEqual(admitUvs(QUAD, [0, 1, 2, 3]), { uvs: null, cornerUvs: null });
    assert.deepEqual(admitUvs({ ...QUAD, uvs: [0, 0, 1, 0, 1, 1, 0, 1], uvFaces: [[0, 1, 2, 3]] }, [0, 1, 2, 3]), { uvs: [0, 0, 1, 0, 1, 1, 0, 1], cornerUvs: [0, 1, 2, 3] });
  });

  test("refuses partial, odd, misshapen, out-of-range, shared and unused UVs", () => {
    const uvs: number[] = [0, 0, 1, 0, 1, 1, 0, 1];
    assert.throws(() => admitUvs({ ...QUAD, uvs }, [0, 1, 2, 3]), /given together/);
    assert.throws(() => admitUvs({ ...QUAD, uvs: [0, 0, 1], uvFaces: [[0, 1, 2, 3]] }, [0, 1, 2, 3]), /u, v pairs/);
    assert.throws(() => admitUvs({ ...QUAD, uvs, uvFaces: [] }, [0, 1, 2, 3]), /one row per face/);
    assert.throws(() => admitUvs({ ...QUAD, uvs, uvFaces: [[0, 1, 2]] }, [0, 1, 2, 3]), /uvFaces\[0\] must name one UV per corner/);
    assert.throws(() => admitUvs({ ...QUAD, uvs, uvFaces: [[0, 1, 2, 4]] }, [0, 1, 2, 3]), /uvFaces\[0\]\[3\] must index a cage UV/);
    assert.throws(() => admitUvs({ ...QUAD, uvs, uvFaces: [[0, 1, 2, 0]] }, [0, 1, 2, 3]), /uv 0 is used by vertices 0 and 3/);
    assert.throws(() => admitUvs({ ...QUAD, uvs: [...uvs, 5, 5], uvFaces: [[0, 1, 2, 3]] }, [0, 1, 2, 3]), /uv 4 is used by no face corner/);
  });
});
