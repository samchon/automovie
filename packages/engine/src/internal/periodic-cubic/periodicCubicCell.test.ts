import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { periodicCubicCell } from "./periodicCubicCell";

describe("periodicCubicCell", () => {
  const m: number = 4;
  const h: number = (2 * Math.PI) / m;

  test("encloses the first cell's offsets from zero to one width", () => {
    const [low, high] = periodicCubicCell(0, m, h);
    assert.equal(low, -Number.MIN_VALUE);
    assert.ok(high >= h && high <= h * (1 + 1e-14), `${high}`);
  });

  test("encloses an interior cell's offsets with boundary rounding", () => {
    const [low, high] = periodicCubicCell(1, m, h);
    assert.ok(low <= 0 && low >= -1e-14, `${low}`);
    assert.ok(high >= h && high <= h + 1e-14, `${high}`);
  });

  test("extends the last cell to the full turn", () => {
    const [, high] = periodicCubicCell(3, m, h);
    const width: number = 2 * Math.PI - 3 * h;
    assert.ok(high >= width && high <= width + 1e-14, `${high}`);
  });
});
