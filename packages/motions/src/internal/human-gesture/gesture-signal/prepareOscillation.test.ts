import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareOscillation } from "./prepareOscillation";

/** Minimum-jerk share 10x^3 - 15x^4 + 6x^5 (Flash and Hogan 1985). */
function minimumJerk(x: number): number {
  return x <= 0 ? 0 : x >= 1 ? 1 : x ** 3 * (10 - 15 * x + 6 * x ** 2);
}

describe("prepareOscillation", () => {
  const cycles: number = 3;
  const signal: (u: number) => number = prepareOscillation(cycles);

  test("rests at and outside the stroke's ends", () => {
    for (const u of [-1, 0, 1, 2]) assert.equal(signal(u), 0);
  });

  test("is the bare sine once the window has eased in", () => {
    for (const u of [0.2, 0.45, 0.8])
      assert.ok(Math.abs(signal(u) - Math.sin(2 * Math.PI * cycles * u)) < 1e-12);
  });

  test("weights the sine by a minimum-jerk window over the first and last 15 %", () => {
    const u: number = 0.06;
    const expected: number =
      Math.sin(2 * Math.PI * cycles * u) * minimumJerk(u / 0.15);
    assert.ok(Math.abs(signal(u) - expected) < 1e-12);
    assert.ok(Math.abs(signal(1 - u) - Math.sin(2 * Math.PI * cycles * (1 - u)) * minimumJerk(u / 0.15)) < 1e-12);
  });

  test("stays within one", () => {
    for (let k: number = 0; k <= 200; ++k) assert.ok(Math.abs(signal(k / 200)) <= 1);
  });
});
