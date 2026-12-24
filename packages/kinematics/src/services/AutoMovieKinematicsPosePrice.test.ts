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

  test("a chain alone is far cheaper than its whole body, and no size is too large to count", (): void => {
    assert.ok(price({ freedoms: 6, rows: 6, links: 3 }) * 20 < price({ freedoms: 53, rows: 29, links: 24 }));
    assert.ok(Number.isInteger(price({ freedoms: 1000, rows: 400, links: 600 })));
    // Without rows there is nothing to solve, and only the links are read.
    assert.equal(price({ freedoms: 12, rows: 0, links: 5 }), 5 * price({ freedoms: 12, rows: 0, links: 1 }));
  });
});
