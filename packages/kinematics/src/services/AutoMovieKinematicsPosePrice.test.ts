import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsPosePrice } from "./AutoMovieKinematicsPosePrice";

describe("The cost of a solve", (): void => {
  const price = (more: Partial<AutoMovieKinematicsPosePrice.IProps>): number =>
    acceptStaged(AutoMovieKinematicsPosePrice.price({ freedoms: 7, rows: 6, ranks: 2, links: 4, ...more }));

  test("more of anything never costs less, and it is a whole number", (): void => {
    assert.ok(Number.isInteger(price({})) && price({}) > 0);
    assert.ok(price({ freedoms: 50 }) > price({}));
    assert.ok(price({ rows: 40 }) >= price({}));
    assert.ok(price({ ranks: 3 }) >= price({}));
    assert.ok(price({ links: 30 }) >= price({}));
  });
});
