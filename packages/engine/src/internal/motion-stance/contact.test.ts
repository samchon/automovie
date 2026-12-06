import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contact } from "./contact";

describe("contact", () => {
  test("keeps only the position and normal that stride reads", () => {
    const position = { x: 1, y: 2, z: 3 };
    const normal = { x: 0, y: 1, z: 0 };
    const kept = contact({ position, normal, rotation: { x: 0, y: 0, z: 0, w: 1 }, slope: 0, gaps: [], moved: 0, demand: 0, slips: false });
    assert.deepEqual(kept, { success: true, value: { position, normal } });
  });
});
