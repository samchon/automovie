import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMagnusStep } from "./IMagnusStep";
import { readStep } from "./readStep";

// p(t) = o + v t + (q / w) t^2 + (c / w^2) t^3 over a 2 s step starting at 1 s.
const STEP: IMagnusStep = {
  start: 1,
  width: 2,
  origin: { x: 1, y: 2, z: 3 },
  velocity: { x: 4, y: 0, z: -1 },
  quadratic: { x: 2, y: -4, z: 0 },
  cubic: { x: 0, y: 8, z: 4 },
  terminal: { position: { x: 13, y: 2, z: 3 }, velocity: { x: 8, y: 8, z: 5 } },
};

function polynomial(t: number) {
  const along = (o: number, v: number, q: number, c: number) => ({
    position: o + v * t + (q / 2) * t * t + (c / 4) * t * t * t,
    velocity: v + q * t + (3 * c / 4) * t * t,
  });
  const x = along(1, 4, 2, 0);
  const y = along(2, 0, -4, 8);
  const z = along(3, -1, 0, 4);
  return {
    position: { x: x.position, y: y.position, z: z.position },
    velocity: { x: x.velocity, y: y.velocity, z: z.velocity },
  };
}

describe("readStep", () => {
  test("reads the step's cubic position and its derivative inside the step", () => {
    for (const time of [1.25, 2, 2.9]) {
      const state = readStep(STEP, time);
      const want = polynomial(time - 1);
      assert.ok(vclose(state.position, want.position, 1e-13), `${time}: ${JSON.stringify(state.position)}`);
      assert.ok(vclose(state.velocity, want.velocity, 1e-13), `${time}: ${JSON.stringify(state.velocity)}`);
    }
  });

  test("returns copies of the origin before the step and of the terminal after it", () => {
    const before = readStep(STEP, 0.5);
    assert.deepEqual(before, { position: STEP.origin, velocity: STEP.velocity });
    assert.notEqual(before.position, STEP.origin);
    const after = readStep(STEP, 3);
    assert.deepEqual(after, STEP.terminal);
    assert.notEqual(after.velocity, STEP.terminal.velocity);
  });
});
