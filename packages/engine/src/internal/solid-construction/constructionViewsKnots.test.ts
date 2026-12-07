
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { constructionViewsKnots } from "./constructionViewsKnots";

describe("constructionViewsKnots", () => {
  test("reads metre stations and values as millimetres", () => {
    assert.deepEqual(
      constructionViewsKnots({ knots: [{ site: "a", station: 0, value: 0.25 }, { site: "b", station: 0.5, value: -0.002 }] }),
      [{ station: 0, value: 250 }, { station: 500, value: -2 }],
    );
  });
});
