import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareTopple } from "./prepareTopple";

test("a toppling body obeys the pendulum and keeps its energy until it lies level", () => {
  const height: number = 0.98, square: number = Gravity.STANDARD / height, h: number = 1e-4;
  for (const [angle, rate] of [[0, 0.5], [0, 3], [0.2, 0.9]] as const) {
    const topple = prepareTopple({ height, angle, rate });
    assert.ok(nclose(topple.angle(0), angle, 1e-9));
    assert.ok(nclose((topple.angle(h) - angle) / h, rate, 1e-2));
    for (const share of [0.2, 0.5, 0.8]) {
      const at: number = share * topple.seconds;
      const [a, b, c] = [topple.angle(at - h), topple.angle(at), topple.angle(at + h)];
      const speed: number = (c - a) / (2 * h);
      assert.ok(nclose((a - 2 * b + c) / h ** 2, square * Math.sin(b), 1e-4));
      assert.ok(nclose(speed ** 2 - rate ** 2, 2 * square * (Math.cos(angle) - Math.cos(b)), 1e-5));
    }
    assert.ok(nclose(topple.angle(topple.seconds - 1e-9), Math.PI / 2, 1e-7));
    assert.equal(topple.angle(topple.seconds + 1), Math.PI / 2);
  }
});
