import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reachHumanOval } from "./reachHumanOval";

const BOUNDS = { inside: 7, outside: 167, front: 90, back: -110 } as const;

test.each([[87, -10], [60, 20], [140, -40]])("every way from %d, %d ends on the ellipse", (left, ahead): void => {
  for (let turn: number = 0; turn < 360; turn += 15) {
    const [across, along]: [number, number] = [AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
    const way: number = reachHumanOval(BOUNDS, [left, ahead], [across, along]);
    assert.ok(way > 0);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot((left + way * across - 87) / 80, (ahead + way * along + 10) / 100) - 1) < 1e-12, `${turn}`);
  }
});
