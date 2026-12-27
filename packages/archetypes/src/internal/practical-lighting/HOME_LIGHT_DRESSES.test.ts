import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCandle } from "../../models/props/household/AutoMovieArchetypeCandle";
import { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const width = (points: Points): number => Math.max(...points.map(({ x }) => x)) - Math.min(...points.map(({ x }) => x));

for (const diameter of [0.012, 0.06])
  test(`high detail melts a pool round the wick of a candle ${diameter} m wide`, () => {
    const length = 0.12;
    const shaft = assertDetailNear(
      (options) => AutoMovieArchetypeCandle.create({ length, diameter, mass: 0.05, ...options }),
      ["shaft"],
      0.1 * diameter,
    )("shaft");
    assert.ok(Math.abs(width(shaft) - diameter) <= 1e-9);
    // The wax lies lower between the rim and the wick, which it still holds.
    const pool = shaft.filter(({ x, y, z }) => y > 0.5 * length && Math.abs(Math.hypot(x, z) - 0.18 * diameter) <= 1e-3 * diameter);
    const top = Math.max(...shaft.map(({ y }) => y));
    assert.ok(pool.length > 0 && pool.every(({ y }) => Math.abs(top - y - 0.08 * diameter) <= 1e-9));
  });

test("high detail rolls the rim of a pendant's shade and sleeves its cord", () => {
  const sizes = { cord: 0.6, wire: 0.006, shade: 0.4, height: 0.2, wall: 0.002, mass: 1.5 };
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePendantLamp.create({ size: "specimen", ...sizes, ...options }),
    ["shade", "cord"],
    0.02,
    [{ swing: [30, 0, 0] }, { swing: [0, -30, 0] }],
  );
  assert.ok(Math.abs(width(points("shade")) - sizes.shade - sizes.wall) <= 1e-9);
  assert.ok(Math.abs(width(points("cord")) - 5.4 * sizes.wire) <= 1e-9);
  assert.ok(Math.abs(width(points("cord").filter(({ y }) => y > -0.5 * sizes.cord)) - sizes.wire) <= 1e-9);
});
