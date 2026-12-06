import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendEnclosureAt } from "./prepareHumanBendEnclosureAt";

test("reads a + b·cos θ + c·sin θ with θ given in degrees", (): void => {
  const at = prepareHumanBendEnclosureAt({ a: 1, b: 2, c: 3 });
  assert.equal(at(0), 3);
  for (const [angle, expected] of [
    [90, 4],
    [180, -1],
    [270, -2],
    [-90, -2],
  ] as const)
    assert.ok(Math.abs(at(angle) - expected) < 1e-12, `${angle}°`);
});

test("repeats each full turn and stays within a ± hypot(b, c)", (): void => {
  const f = { a: -0.25, b: 0.6, c: -0.8 };
  const at = prepareHumanBendEnclosureAt(f);
  const amplitude: number = Math.hypot(f.b, f.c);
  for (let angle: number = -400; angle <= 400; angle += 7.5) {
    const value: number = at(angle);
    assert.ok(Math.abs(at(angle + 360) - value) < 1e-12);
    assert.ok(value <= f.a + amplitude + 1e-12 && value >= f.a - amplitude - 1e-12);
  }
});
