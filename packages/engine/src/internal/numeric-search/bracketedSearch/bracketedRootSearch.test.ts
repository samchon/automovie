import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRootSearch } from "@automovie/interface";

import { bracketedRootSearch } from "./bracketedRootSearch";

describe("bracketedRootSearch", () => {
  test("refuses at the first argument without a reading", () => {
    assert.deepEqual(
      bracketedRootSearch((x: number): number | null => (x === 0 ? null : x - 1), 0, 2, 1e-9),
      { success: false, type: "evaluation", at: 0 },
    );
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number | null => (x > 0 && x < 2 ? null : x - 1.5),
      0,
      2,
      1e-9,
    );
    assert.equal(found.success, false);
    assert.ok(!found.success && found.type === "evaluation" && found.at > 0 && found.at < 2);
  });

  test("reports the last argument and the remaining bracket when the limit runs out", () => {
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number => Math.cbrt(x - 0.3),
      0,
      1,
      1e-15,
      2,
    );
    assert.ok(!found.success && found.type === "limit");
    if (!found.success && found.type === "limit") {
      // The cube root's zero, 0.3, stays inside the reported bracket.
      assert.ok(found.low < 0.3 && 0.3 < found.high, `${found.low} ${found.high}`);
      assert.ok(found.at >= found.low && found.at <= found.high);
    }
  });

  test("succeeds within the tolerance of the root", () => {
    const found: IAutoMovieRootSearch = bracketedRootSearch(
      (x: number): number => Math.cos(x),
      0,
      3,
      1e-13,
    );
    assert.ok(found.success && Math.abs(found.value - Math.PI / 2) <= 1e-13);
  });
});
