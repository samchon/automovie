import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

/**
 * Round balls with the distance from the middle, in radii, of what tells them from a plain one:
 * the bottom of a seam or a channel, or the top of the felt's edge, the thread or the stitches.
 */
const ROUND = [
  ["football", 0.978, 0.004],
  ["volleyball", 0.978, 0.004],
  ["basketball", 0.982, 0.004],
  ["tennis", Math.hypot(1.014, 0.05), 0.001],
  ["baseball", Math.hypot(1.026, 0.07), 0.0015],
  ["cricket", Math.hypot(1.0137, 1 - 0.9493), 0.001],
] as const;

describe("high detail of balls", (): void => {
  for (const [kind, mark, limit] of ROUND)
    test(kind, (): void => {
      const ball = assertDetailNear((options) => AutoMovieArchetypeBall.create({ kind, ...options }, 1), ["ball"], limit)("ball");
      const heights = ball.map(({ y }) => y);
      const [low, high] = [
        heights.reduce((least, y) => Math.min(least, y), Infinity), heights.reduce((most, y) => Math.max(most, y), -Infinity),
      ];
      const radii = ball.map(({ x, y, z }) => Math.hypot(x, y - (low + high) / 2, z) / ((high - low) / 2));
      assert.ok(radii.some((radius) => Math.abs(radius - mark) < 0.003), `${mark}`);
      assert.ok(radii.some((radius) => Math.abs(radius - 1) < 0.003), "the cover beside it");
    });

  test("a football of the American kind has laces between panels", (): void => {
    const create = (kind: AutoMovieArchetypeBall.Kind) => (options: AutoMovieArchetypeDetail.IOptions) => AutoMovieArchetypeBall.create({ kind, ...options }, 1);
    const laced = assertDetailNear(create("americanFootball"), ["ball"], 0.004)("ball");
    const plain = assertDetailNear(create("rugby"), ["ball"], 0.004)("ball");
    const above = (points: typeof laced): number => {
      const half = Math.max(...points.map(({ z }) => z));
      return points.filter(({ y, z }) => Math.hypot(y - half, z) > 1.005 * half).length;
    };
    assert.ok(above(laced) > 0);
    assert.equal(above(plain), 0);
  });

  test("a water polo ball has the channels of a basketball", (): void => {
    assertDetailNear((options) => AutoMovieArchetypeWaterPoloBall.create({ ...options }, 2), ["ball"], 0.004);
  });

  test("a puck is knurled by 90 ribs", (): void => {
    const puck = assertDetailNear((options) => AutoMovieArchetypeBall.create({ kind: "puck", ...options }, 3), ["ball"], 0.002)("ball");
    const radius = Math.max(...puck.map(({ x, z }) => Math.hypot(x, z)));
    const crests = puck.filter(({ x, z }) => Math.hypot(x, z) > 0.999 * radius);
    assert.equal(new Set(crests.map(({ x, z }) => `${Math.round(1e6 * x)},${Math.round(1e6 * z)}`)).size, 90);
  });

  test("the golf cover has 384 separate cup bottoms and preserves its diameter", (): void => {
    const points = assertDetailNear((options) => AutoMovieArchetypeBall.create({ kind: "golf", ...options }, 7), ["ball"], 0.001)("ball");
    const radius = points.reduce((r, p) => Math.max(r, p.x), 0);
    const bottoms = new Set<string>();
    for (const { x, y, z } of points) {
      const r = Math.hypot(x, y - radius, z) / radius;
      assert.ok(r <= 1 + 1e-12 && r >= 0.993 - 1e-12);
      if (Math.abs(r - 0.993) <= 1e-12) bottoms.add(`${x},${y},${z}`);
    }
    assert.equal(bottoms.size, 384);
  });

  test("the bowling ball has two finger sockets and one lower thumb socket", (): void => {
    const points = assertDetailNear((options) => AutoMovieArchetypeBall.create({ kind: "bowling", ...options }, 7), ["ball"], 0.002)("ball");
    const radius = points.reduce((r, p) => Math.max(r, p.x), 0);
    const sockets = new Set<string>();
    for (const { x, y, z } of points) {
      const r = Math.hypot(x, y - radius, z) / radius;
      assert.ok(r <= 1 + 1e-12 && r >= 0.55 - 1e-12);
      if (Math.abs(r - 0.55) <= 1e-12) {
        assert.ok(z > 0);
        sockets.add(`${Math.sign(x)},${Math.sign(y - radius)}`);
      }
    }
    assert.deepEqual([...sockets].sort(), ["-1,1", "1,-1", "1,1"]);
  });

  test("a ball of a smooth kind is the same in both", (): void => {
    assert.deepEqual(AutoMovieArchetypeBall.create({ kind: "pool", detail: "high" }, 1), AutoMovieArchetypeBall.create({ kind: "pool" }, 1));
  });
});
