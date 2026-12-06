import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidsQuadrupedAttachments } from "./solidsQuadrupedAttachments";

describe("solidsQuadrupedAttachments", (): void => {
  test("hangs the trunk barrel's axis one half-depth below the back across the trunk's length", (): void => {
    const barrel = { halfWidth: 0.3, halfDepth: 0.25 };
    const solids = solidsQuadrupedAttachments({
      back: 1.4,
      trunk: 1.2,
      barrel,
      quarters: { x: 0, y: 1.2, z: -0.9 },
    });
    assert.deepEqual(solids.trunk.from, { x: 0, y: 1.15, z: -0.6 });
    assert.deepEqual(solids.trunk.to, { x: 0, y: 1.15, z: 0.6 });
    assert.deepEqual(solids.hindquarters.from, solids.trunk.from);
    assert.deepEqual(solids.hindquarters.to, { x: 0, y: 1.2, z: -0.9 });
    assert.deepEqual(solids.trunk.section, barrel);
  });

  test("copies every record it returns", (): void => {
    const barrel = { halfWidth: 0.3, halfDepth: 0.25 };
    const quarters = { x: 0, y: 1.2, z: -0.9 };
    const solids = solidsQuadrupedAttachments({ back: 1.4, trunk: 1.2, barrel, quarters });
    assert.notEqual(solids.trunk.section, barrel);
    assert.notEqual(solids.hindquarters.to, quarters);
    assert.notEqual(solids.hindquarters.from, solids.trunk.from);
  });
});
