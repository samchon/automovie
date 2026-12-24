import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { create } from "./create";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

function pair(value: number): IAutoMovieViewPart.IPair {
  const outline: IAutoMovieViewPart.IOutline = {
    knots: [
      { site: "low", station: 0, value: 0 },
      { site: "high", station: 1, value },
    ],
  };
  return { positive: outline, negative: outline };
}

function part(
  stations: number[],
  pole: IAutoMovieViewPart["pole"],
  side: number,
): IAutoMovieViewPart {
  return {
    name: "limb",
    axis: {} as IAutoMovieViewPart["axis"],
    stations,
    front: pair(1),
    side: pair(side),
    fullness: {} as IAutoMovieViewPart["fullness"],
    pole,
    order: 0,
    samples: 0,
  };
}

describe("create", () => {
  test("prepares the four signed view edges in front, side order", () => {
    const result = create(part([0, 1], undefined, 2));
    assert.deepEqual(
      result.curves.map((c) => [c.name, c.direction, c.outline !== null]),
      [
        ["front.positive", "u", true],
        ["front.negative", "u", true],
        ["side.positive", "v", true],
        ["side.negative", "v", true],
      ],
    );
    assert.deepEqual(result.diagnostics, []);
  });

  test("places a declared pole at the first principal station", () => {
    // A bottom pole at 0 matches the zero first knot, so every edge prepares
    // a root parameter about it.
    const result = create(part([0, 1], "bottom", 2));
    assert.ok(result.curves.every((c) => c.outline?.parameter?.type === "root"));
  });

  test("reports each refused edge without stopping the others", () => {
    // A top pole at 1 refuses the edges whose top knot is not zero.
    const result = create(part([0, 1], "top", 0));
    assert.deepEqual(
      result.curves.map((c) => c.outline !== null),
      [false, false, true, true],
    );
    assert.equal(result.diagnostics.length, 2);
    assert.ok(result.diagnostics.every((d) => d.contract === "pole knot"));
  });

  test("leaves every edge unprepared when a pole has no station", () => {
    const result = create(part([], "both", 1));
    assert.ok(result.curves.every((c) => c.outline === null));
    assert.deepEqual(result.diagnostics, [
      {
        producer: "view.limb",
        level: 2,
        contract: "stations",
        detail: "pole both has no principal station to stand at",
      },
    ]);
  });
});
