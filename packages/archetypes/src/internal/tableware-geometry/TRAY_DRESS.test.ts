import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const WALLS = ["wallFront", "wallBack", "wallLeft", "wallRight"];

for (const wall of [0.006, 0.012])
  test(`high detail rounds the rim of a tray whose wall is ${wall} m thick`, () => {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeServingTray.create({
        model: "smorling", ...AutoMovieArchetypeServingTray.REFERENCE, wall, ...options,
      }),
      ["floor", ...WALLS],
      0.6 * wall,
    )("wallFront");
    const top = Math.max(...points.map(({ y }) => y));
    const rim = points.filter(({ y }) => y >= top - 1e-9).map(({ z }) => z);
    assert.ok(Math.abs(Math.max(...rim) - Math.min(...rim) - 0.2 * wall) <= 1e-9);
  });

test("high detail gives the posts of a basket a boss at both ends", () => {
  const post = assertDetailNear(
    (options) => AutoMovieArchetypeCarryBasket.create({
      model: "risatorp25", ...AutoMovieArchetypeCarryBasket.REFERENCE, ...options,
    }),
    ["floor", ...WALLS, "frontPost", "backPost"],
    0.6 * AutoMovieArchetypeCarryBasket.REFERENCE.wall,
  )("frontPost");
  const levels = post.map(({ y }) => y);
  const middle = 0.5 * (Math.max(...levels) + Math.min(...levels));
  const reach = (points: typeof post): number =>
    Math.max(...points.map(({ x }) => x)) - Math.min(...points.map(({ x }) => x));
  const upper = post.filter(({ y }) => y > middle);
  const lowestOfUpper = Math.min(...upper.map(({ y }) => y));
  const shaft = upper.filter(({ y }) => y <= lowestOfUpper + 1e-9);
  assert.ok(Math.abs(reach(shaft) - 0.8 * reach(post)) <= 1e-9);
});
