import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { loopSection } from "./loopSection";

describe("loopSection", () => {
  test("reads tanh 0 = 0 and sech 0 = 1 at the loop's centre", () => {
    assert.deepEqual(loopSection(0), { tanh: 0, sech: 1 });
  });

  test("keeps tanh^2 + sech^2 = 1 and an even sech", () => {
    for (const phase of [-3, -0.5, 0.7, 2]) {
      const { tanh, sech } = loopSection(phase);
      assert.ok(nclose(tanh * tanh + sech * sech, 1, 1e-15));
      assert.equal(sech, loopSection(-phase).sech);
      assert.ok(nclose(sech, 1 / Math.cosh(phase), 1e-15));
    }
  });

  test("stays finite where cosh overflows", () => {
    const { tanh, sech } = loopSection(800);
    assert.equal(tanh, 1);
    assert.equal(sech, 0);
  });
});
