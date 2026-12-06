import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bare } from "./bare";
import { length } from "./length";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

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

test("measures the ellipse perimeter, also in an axis-scale metric", (): void => {
  const section = bare(box, shoulders);
  assert.ok(Math.abs(length(section)! - perimeter(3, 2)) < 1e-7);
  assert.ok(Math.abs(length(section, [2, 1])! - perimeter(6, 2)) < 1e-7);
  assert.ok(Math.abs(length(section, [-2, 1])! - perimeter(6, 2)) < 1e-7);
});

test("admits no length for a zero scale or a failed source", (): void => {
  assert.equal(length(bare(box, shoulders), [0, 1]), null);
  assert.equal(length(bare(box, [0, E, E, E])), null);
});
