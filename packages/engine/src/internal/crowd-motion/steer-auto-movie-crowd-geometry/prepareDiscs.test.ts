import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDiscs } from "./prepareDiscs";

describe("prepareDiscs", () => {
  const discs = prepareDiscs(1);

  test("meets a still disc head-on when the centres close to the summed radius", () => {
    // The gap of 4 m closes to 1 m at 2 m/s after 1.5 s.
    const hit = discs(0, 0, 2, 0, 4, 0, 0, 0);
    assert.ok(hit !== null);
    assert.equal(hit.time, 1.5);
    // The normal points from the other back toward the agent.
    assert.deepEqual([hit.nx, hit.nz + 0, hit.ux, hit.uz], [-1, 0, 2, 0]);
  });

  test("uses the velocity relative to a moving disc", () => {
    const hit = discs(0, 0, 3, 0, 4, 0, 1, 0);
    assert.ok(hit !== null && hit.time === 1.5 && hit.ux === 2);
  });

  test("misses a disc that is passed wide, receding or matched in velocity", () => {
    assert.equal(discs(0, 0, 1, 0, 4, 3, 0, 0), null);
    assert.equal(discs(0, 0, -1, 0, 4, 0, 0, 0), null);
    assert.equal(discs(0, 0, 1, 0, 4, 0, 1, 0), null);
  });

  test("reports overlapping discs in contact now, apart along their centres", () => {
    const hit = discs(0, 0, 0, 0, 0.3, 0.4, 0, 0);
    assert.ok(hit !== null);
    assert.equal(hit.time, 0);
    assert.ok(Math.abs(hit.nx + 0.6) < 1e-15 && Math.abs(hit.nz + 0.8) < 1e-15);
    assert.equal(discs(0, 0, 0, 0, 0, 0, 0, 0), null);
  });
});
