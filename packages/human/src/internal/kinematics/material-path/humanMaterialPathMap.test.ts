import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanPathRunsIdentity } from "../path-runs/humanPathRunsIdentity";
import { humanMaterialPathMap } from "./humanMaterialPathMap";

describe("humanMaterialPathMap", () => {
  test("stretches a two-centre path linearly from its first centre", () => {
    const read = humanMaterialPathMap(
      { centres: [[0, 0, 0], [0, -10, 0]], halves: [] },
      { centres: [[0, 0, 0], [0, -20, 0]], halves: [] },
    );
    assert.deepEqual(read.jet(5), [10, 2, 0]);
    assert.equal(read(10), 20);
  });

  test("returns the shared identity for paths with the same joints", () => {
    const path = { centres: [[0, 0, 0], [4, 0, 0], [10, 0, 0]], halves: [0] };
    assert.strictEqual(humanMaterialPathMap(path, { centres: [[0, 0, 0], [4, 0, 0], [10, 0, 0]], halves: [0] }), humanPathRunsIdentity);
  });

  test("keeps every station of a held root and moves the run past it", () => {
    // Joints at 0, 4, 10 against 0, 4, 16; the root held to 4 with no window.
    const read = humanMaterialPathMap(
      { centres: [[0, 0, 0], [4, 0, 0], [10, 0, 0]], halves: [0] },
      { centres: [[0, 0, 0], [4, 0, 0], [16, 0, 0]], halves: [0] },
      { station: 4, window: 0 },
    );
    assert.equal(read(3), 3);
    assert.equal(read(4), 4);
    assert.equal(read(7), 10);
    assert.equal(read(10), 16);
  });

  test("refuses unequal centre counts, a hold outside the path and a moved end inside the hold", () => {
    assert.throws(
      () => humanMaterialPathMap({ centres: [[0, 0, 0], [1, 0, 0]], halves: [] }, { centres: [[0, 0, 0], [1, 0, 0], [2, 0, 0]], halves: [0] }),
      /different centres/,
    );
    const reference = { centres: [[0, 0, 0], [4, 0, 0], [10, 0, 0]], halves: [0] };
    assert.throws(
      () => humanMaterialPathMap(reference, { centres: [[0, 0, 0], [4, 0, 0], [16, 0, 0]], halves: [0] }, { station: 0, window: 0 }),
      /held root must end inside the path/,
    );
    assert.throws(
      () => humanMaterialPathMap(reference, { centres: [[0, 0, 0], [5, 0, 0], [16, 0, 0]], halves: [0] }, { station: 6, window: 0 }),
      /a run end inside the held root moved: 4 to 5/,
    );
  });

  test("keeps a held root with a blend window fixed before the blend and lands at the stretched terminal station", () => {
    const reference = { centres: [[0, 0, 0], [0, 10, 0]], halves: [] };
    const person = { centres: [[0, 0, 0], [0, 20, 0]], halves: [] };
    const read = humanMaterialPathMap(reference, person, { station: 4, window: 1 });
    assert.deepEqual(read.jet(3), [3, 1, 0]);
    assert.ok(Math.abs(read(10) - 20) <= 1e-12);
    for (const hold of [{ station: 4, window: -1 }, { station: 10, window: 1 }])
      assert.throws(() => humanMaterialPathMap(reference, person, hold), /held root must end inside/);
  });
});
