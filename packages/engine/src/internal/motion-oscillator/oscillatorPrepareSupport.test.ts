import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { oscillatorPrepareSupport } from "./oscillatorPrepareSupport";

describe("oscillatorPrepareSupport", () => {
  const w: number = 2 * Math.PI * 2;
  const settled: number = 9.8 / (w * w);

  test("compresses as 1 + (e·ωt − 1)·e^−ωt of the static depth and peaks at its maximum", () => {
    const excess: number = 2;
    const speed: number = (1 + excess) * (9.8 / w);
    const result = oscillatorPrepareSupport({ frequency: 2, speed, acceleration: 9.8, travel: 1 });
    assert.ok(result.success);
    assert.ok(nclose(result.settledDepth, settled, 1e-16));
    let highest: number = 0;
    for (let i: number = 0; i <= 400; ++i) {
      const t: number = i / 400;
      const s: number = w * t;
      const depth: number = result.at(t).depth;
      assert.ok(nclose(depth, settled * (1 + (excess * s - 1) * Math.exp(-s)), 1e-15), `${t}`);
      highest = Math.max(highest, depth);
    }
    assert.ok(highest <= result.peak && nclose(highest, result.peak, 1e-6));
    assert.deepEqual(result.at(Infinity), { depth: settled, speed: 0 });
    assert.ok(nclose(result.at(0).speed, speed, 1e-15));
  });

  test("settles without overshoot from a slow arrival", () => {
    const result = oscillatorPrepareSupport({ frequency: 2, speed: 0.5 * (9.8 / w), acceleration: 9.8, travel: 1 });
    assert.ok(result.success);
    assert.equal(result.peak, settled);
  });

  test("refuses bad parameters, too little travel and a lift-off rebound", () => {
    const bad = oscillatorPrepareSupport({ frequency: 0, speed: 1, acceleration: 9.8, travel: 1 });
    assert.deepEqual(bad, { success: false, type: "parameter" });
    const shallow = oscillatorPrepareSupport({ frequency: 2, speed: 3, acceleration: 9.8, travel: settled });
    assert.deepEqual(shallow, { success: false, type: "travel" });
    const hard = oscillatorPrepareSupport({ frequency: 2, speed: 30 * (9.8 / w), acceleration: 9.8, travel: 100 });
    assert.deepEqual(hard, { success: false, type: "separation" });
  });
});
