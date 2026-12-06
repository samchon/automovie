import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { arcAboveMargin } from "./arcAboveMargin";

const COSINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 1, c: 0 };

describe("arcAboveMargin", () => {
  test("returns the arc where cos s exceeds 1/2, from -60 to 60 degrees", () => {
    const arc = arcAboveMargin(COSINE, 0.5);
    assert.ok(arc !== null && arc !== "all");
    assert.ok(Math.abs(arc.from + 60) <= 1e-12);
    assert.ok(Math.abs(arc.to - 60) <= 1e-12);
  });

  test("returns null at tangency and the whole turn below the trough", () => {
    assert.equal(arcAboveMargin(COSINE, 1), null);
    assert.equal(arcAboveMargin(COSINE, -2), "all");
  });
});
