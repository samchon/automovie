import type { IAutoMovieDisplayRows } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisplayRows } from "./createDisplayRows";

describe("createDisplayRows", () => {
  test("allocates frames × samples × (parts + 1) × 8 zero lanes", () => {
    const rows: IAutoMovieDisplayRows = createDisplayRows({
      rate: 30,
      start: 0,
      frames: 5,
      offsets: Float64Array.of(0, 0.5, 0.75),
      order: ["hips", "head"],
    });
    assert.equal(rows.values.length, 5 * 3 * 3 * 8);
    assert.ok(rows.values.every((value: number) => Object.is(value, 0)));
    assert.deepStrictEqual(rows.order, ["hips", "head"]);
  });
});
