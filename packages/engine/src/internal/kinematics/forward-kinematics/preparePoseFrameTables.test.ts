import type { IPoseFrameTables } from "./IPoseFrameTables";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseFrameTables } from "./preparePoseFrameTables";

describe("preparePoseFrameTables", () => {
  test("packs names, parents, spans, rest rotations and offsets row by row", () => {
    const tables: IPoseFrameTables = preparePoseFrameTables([
      {
        name: "hips",
        parent: -1,
        span: 2,
        translation: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      {
        name: "spine",
        parent: 0,
        span: 1,
        translation: { x: -4, y: 5, z: -6 },
        rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      },
    ]);
    assert.equal(tables.count, 2);
    assert.deepEqual(tables.names, ["hips", "spine"]);
    assert.deepEqual([...tables.parents], [-1, 0]);
    assert.deepEqual([...tables.spans], [2, 1]);
    assert.deepEqual([...tables.rests], [0, 0, 0, 1, 0.5, 0.5, 0.5, 0.5]);
    assert.deepEqual([...tables.offsets], [1, 2, 3, -4, 5, -6]);
  });
});
