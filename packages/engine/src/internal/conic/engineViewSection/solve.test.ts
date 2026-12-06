import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solve } from "./solve";

// The ellipse perimeter by the Gauss-Kummer series pi (a + b) sum binom(1/2, n)^2 h^n.
function perimeter(a: number, b: number): number {
  const h: number = ((a - b) / (a + b)) ** 2;
  let coefficient: number = 1;
  let sum: number = 1;
  for (let n: number = 1; n < 60; n++) {
    coefficient *= (0.5 - (n - 1)) / n;
    sum += coefficient * coefficient * h ** n;
  }
  return Math.PI * (a + b) * sum;
}

test("accepts the ellipse for its own perimeter", (): void => {
  const solved = solve("test", { extents: [3, 2, 3, 2] }, perimeter(3, 2));
  assert.deepEqual(solved.diagnostics, []);
  assert.ok(Math.abs(solved.section!.shoulders[0] - (Math.SQRT2 - 1)) < 1e-6);
});

test("solves a requested girth inside the reach within the tolerance", (): void => {
  for (const girth of [6.0, 7.0, 7.6]) {
    const solved = solve("test", { extents: [1, 1, 1, 1] }, girth);
    assert.deepEqual(solved.diagnostics, [], `${girth}`);
    assert.ok(Math.abs(solved.section!.girth - girth) <= 1e-6, `${girth}: ${solved.section!.girth}`);
  }
});

test("returns the reached end with a diagnostic outside the reach", (): void => {
  const solved = solve("test", { extents: [1, 1, 1, 1] }, 100);
  assert.equal(solved.diagnostics.length, 1);
  assert.equal(solved.diagnostics[0]!.contract, "girth in reach");
  assert.equal(solved.diagnostics[0]!.producer, "test");
  assert.ok(solved.section!.girth < 8);
});
