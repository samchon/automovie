import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";
import { constructionBoundary } from "./constructionBoundary";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftRelief } from "../../geometry/loft/IAutoMovieLoftRelief";

describe("constructionBoundary", () => {
  const RELIEF: string = "Different section orders require native ends without relief fields.";
  // Order-1 chains from station 0 to 10: every row holds two entries.
  const layer = (y: number): IAutoMovieLoftChain.ILayer => ({
    y,
    coefficients: [1, 0],
    slopes: [0, 0],
    curvatures: [0, 0],
  });
  const chain = (reliefs: IAutoMovieLoftRelief[]): IAutoMovieLoftChain => ({
    name: "column",
    order: 1,
    rule: "polar",
    samples: 4,
    layers: [layer(0), layer(10)],
    reliefs,
  });
  const relief = (start: number, end: number): IAutoMovieLoftRelief => ({
    name: "bump",
    stations: { start, end },
    phases: { start: 0, end: 1 },
    axis: [1, 0, 0],
    rows: 7,
    columns: 7,
    heights: Array.from({ length: 49 }, (_: unknown, i: number): number => (i === 24 ? 1 : 0)),
  });

  test("refuses a relief whose window reaches the shared end", () => {
    for (const [start, end] of [[5, 12], [2, 10]] as const)
      assert.equal(
        readGeometryRefusal(
          constructionBoundary(chain([relief(start, end)]), "top", chain([]), "bottom", 1),
        ),
        RELIEF,
      );
  });

  test("passes a relief that stays away from the shared end to the native checks", () => {
    // The relief is zero outside its window, so the native end is unchanged.
    const result = constructionBoundary(chain([relief(2, 8)]), "top", chain([]), "bottom", 1);
    assert.notEqual(result.success ? null : readGeometryRefusal(result), RELIEF);
  });
});
