import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHumanLidTurn } from "./measureHumanLidTurn";
import { turnHumanLidRay } from "./turnHumanLidRay";

test("a measured turn brings one direction onto the other, also over an axis of the eye", (): void => {
  const rays: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = [
    [[1, 0, 0], [0.6, 0.8, 0]], [[0.01, 0.01, 1], [-0.01, -0.02, 1]], [[1, 0, 0], [1, 0, 0]],
  ];
  for (const [from, to] of rays) {
    const turned: AutoMovieVector3Tuple = turnHumanLidRay(from, ...measureHumanLidTurn(from, to));
    const scale: number = AutoMovieGeometryMath.hypot(...to) / AutoMovieGeometryMath.hypot(...from);
    turned.forEach((value: number, k: number): void => assert.ok(Math.abs(scale * value - to[k]!) < 1e-12));
  }
});
