import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rangeHatchbackCarFigures } from "./rangeHatchbackCarFigures";

function near(actual: [number, number], expected: [number, number]): void {
  assert.ok(
    Math.abs(actual[0] - expected[0]) < 1e-12 && Math.abs(actual[1] - expected[1]) < 1e-12,
    `${actual} is not ${expected}`,
  );
}

describe("rangeHatchbackCarFigures", (): void => {
  test("spans the Jazz and Civic grades' lock-to-lock turns", (): void => {
    // Civic Sport and Advance at 2.2 turns, Jazz Crosstar Advance at 2.63.
    near(rangeHatchbackCarFigures("lockTurns"), [2.2, 2.63]);
  });

  test("spans the grades' tyre diameters from 185/60 R15 to 215/50 R17", (): void => {
    // 2 x 111 mm sidewall + 381 mm rim; 2 x 107.5 mm sidewall + 431.8 mm rim,
    // taller than the 235/40 R18's 2 x 94 mm + 457.2 mm.
    near(rangeHatchbackCarFigures("wheelDiameter"), [0.603, 0.6468]);
  });

  test("closes on the one figure a single grade states", (): void => {
    near(rangeHatchbackCarFigures("mass"), [1503, 1503]);
  });
});
