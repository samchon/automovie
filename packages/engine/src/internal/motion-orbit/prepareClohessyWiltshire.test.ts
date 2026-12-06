import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareClohessyWiltshire } from "./prepareClohessyWiltshire";

describe("prepareClohessyWiltshire", () => {
  test("reads the closed-form transition blocks at n t", () => {
    const n: number = 0.002;
    const t: number = 900;
    const step = prepareClohessyWiltshire(n)(t);
    const angle: number = n * t;
    assert.ok(nclose(step.cosine, Math.cos(angle), 1e-15));
    assert.ok(nclose(step.deficit, 1 - Math.cos(angle), 1e-15));
    assert.ok(nclose(step.sine, Math.sin(angle) / n, 1e-12));
    assert.ok(nclose(step.coupling, (2 * (1 - Math.cos(angle))) / n, 1e-12));
    assert.ok(nclose(step.drift, 6 * (Math.sin(angle) - angle), 1e-15));
    assert.ok(nclose(step.ahead, (4 * Math.sin(angle)) / n - 3 * t, 1e-9));
  });

  test("reduces to free drift at zero rate and as the rate vanishes", () => {
    assert.deepEqual(prepareClohessyWiltshire(0)(5), { cosine: 1, deficit: 0, sine: 5, coupling: 0, drift: 0, ahead: 5 });
    const small = prepareClohessyWiltshire(1e-9)(5);
    assert.ok(nclose(small.sine, 5, 1e-12));
    assert.ok(nclose(small.ahead, 5, 1e-6));
  });
});
