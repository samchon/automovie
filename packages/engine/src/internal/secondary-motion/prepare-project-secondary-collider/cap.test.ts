import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { cap } from "./cap";

describe("cap", () => {
  const base = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };

  test("leaves a tip outside the cap", () => {
    const tip = { x: 2, y: 0, z: 0 };
    assert.equal(cap(base, 2, tip, up, 0.5), tip);
  });

  test("moves a tip inside the cap to the rim on its own side", () => {
    // At 30° from the inward axis, the rim at cos 60° lies at (√3, 1)·length/2.
    const result = cap(base, 2, { x: 1, y: Math.sqrt(3), z: 0 }, up, 0.5);
    assert.ok(vclose(result, { x: Math.sqrt(3), y: 1, z: 0 }, 1e-15));
  });

  test("chooses a fixed side for a tip on the inward axis and the far pole for a full cap", () => {
    const result = cap(base, 2, { x: 0, y: 2, z: 0 }, up, 0);
    assert.ok(vclose(result, { x: 0, y: 0, z: -2 }, 1e-15));
    assert.deepEqual(cap(base, 2, { x: 0, y: 2, z: 0 }, up, -1), { x: 0, y: -2, z: 0 });
  });
});
