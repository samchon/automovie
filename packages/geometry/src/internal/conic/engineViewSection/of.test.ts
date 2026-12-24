import assert from "node:assert/strict";
import { test } from "vitest";

import { of } from "./of";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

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

test("measures the girth and the diagonals of the ellipse section", (): void => {
  const section = of(box, shoulders);
  assert.ok(Math.abs(section.girth - perimeter(3, 2)) < 1e-7);
  for (const value of section.diagonals) assert.ok(Math.abs(value - Math.sqrt(13 / 2)) < 1e-14);
});

test("measures a failed source as Infinity", (): void => {
  assert.equal(of(box, [0, E, E, E]).girth, Infinity);
});
