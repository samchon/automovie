import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerPredicted } from "./prepareStaggerPredicted";

test("starts at the given extrapolated centre and runs away from the held pressure as e^(w t)", () => {
  const held = { x: 1, y: 0, z: 1 };
  const xi0 = { x: 1.1, y: 0, z: 1.2 };
  const w = 3;
  const predicted = prepareStaggerPredicted(held, xi0, w);
  assert.deepEqual(predicted(0), xi0);
  const at = predicted(0.4);
  const grow = Math.exp(1.2);
  assert.ok(Math.abs(at.x - (1 + 0.1 * grow)) < 1e-12 && Math.abs(at.z - (1 + 0.2 * grow)) < 1e-12);
});

test("stays on the line through the pressure and the start, the capture-point divergence", () => {
  const predicted = prepareStaggerPredicted({ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0, z: -0.4 }, 2.5);
  for (const t of [0.1, 0.25, 0.6]) {
    const at = predicted(t);
    assert.ok(Math.abs(at.x * -0.4 - at.z * 0.3) < 1e-12, String(t));
  }
});

test("holds still when the extrapolated centre sits on the pressure", () => {
  const held = { x: 2, y: 0, z: -1 };
  assert.deepEqual(prepareStaggerPredicted(held, { ...held }, 3)(0.5), held);
});
