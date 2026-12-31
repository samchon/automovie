import type { IAutoMovieRootSearch } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryIllinois } from "./AutoMovieGeometryIllinois";

describe("AutoMovieGeometryIllinois", (): void => {
  test("bounds function readings against bisection at the same residual", () => {
    for (const scale of [1e-100, 1, 1e100]) {
      const f = (x: number): number => (x / scale) ** 2 - 2;
      const tolerance = 1e-12;
      let lo = 0, hi = 2 * scale, bisections = 2;
      for (; bisections < 64; ) {
        const mid = (lo + hi) / 2;
        const value = f(mid);
        ++bisections;
        if (Math.abs(value) <= tolerance) break;
        if (value < 0) lo = mid;
        else hi = mid;
      }
      let reads = 0;
      const root = AutoMovieGeometryIllinois.root((x) => {
        ++reads;
        return f(x);
      }, 0, 2 * scale, tolerance, 20);
      assert.ok(root !== null && Math.abs(f(root)) <= tolerance);
      assert.ok(bisections < 64 && reads < bisections && reads <= 22);
    }
  });

  test("finds roots across scales and reports bracket, evaluation and limit refusals", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const target: number = 0.7 * scale;
      const f = (x: number): number => {
        const d: number = (x - target) / scale;
        return d * d * d + d;
      };
      const r: number | null = AutoMovieGeometryIllinois.root(
        f,
        -2 * scale,
        3 * scale,
        1e-12,
        80,
      );
      assert.notEqual(r, null);
      assert.ok(Math.abs(r! - target) <= 1e-10 * scale);

      // Reversed bracket order [b, a] yields the same root.
      const rev: number | null = AutoMovieGeometryIllinois.root(
        f,
        3 * scale,
        -2 * scale,
        1e-12,
        80,
      );
      assert.notEqual(rev, null);
      assert.ok(Math.abs(rev! - target) <= 1e-10 * scale);

      // Exact zero at a bracket endpoint terminates immediately.
      assert.equal(
        AutoMovieGeometryIllinois.root(f, target, 3 * scale, 1e-12, 10),
        target,
      );

      // search() returns success on a sign-changing bracket.
      const found: IAutoMovieRootSearch = AutoMovieGeometryIllinois.search(
        f,
        -2 * scale,
        3 * scale,
        1e-12,
        80,
      );
      assert.equal(found.success, true);
      if (found.success)
        assert.ok(Math.abs(found.value - target) <= 1e-10 * scale);
    }

    // Same-sign ends do not bracket a sign change -> null for root(), bracket refusal for search().
    const positive = (x: number): number => x * x + 1;
    assert.equal(AutoMovieGeometryIllinois.root(positive, -1, 2, 1e-12, 20), null);
    const bracketRefusal: IAutoMovieRootSearch =
      AutoMovieGeometryIllinois.search(positive, -1, 2, 1e-12, 20);
    assert.equal(bracketRefusal.success, false);
    if (!bracketRefusal.success)
      assert.equal(bracketRefusal.value.type, "bracket");

    // Unreadable function value -> evaluation refusal naming the unread argument.
    const partial = (x: number): number | null =>
      x === 0 ? null : x < 0 ? -1 : 1;
    const evalRefusal: IAutoMovieRootSearch =
      AutoMovieGeometryIllinois.search(partial, -1, 1, 1e-12, 20);
    assert.equal(evalRefusal.success, false);
    if (!evalRefusal.success) {
      assert.equal(evalRefusal.value.type, "evaluation");
      if (evalRefusal.value.type === "evaluation")
        assert.equal(evalRefusal.value.at, 0);
    }

    // Iteration limit exhaustion -> limit refusal for search(), last estimate for root().
    const steep = (x: number): number => x * x * x * x * x - 0.5;
    const limitRefusal: IAutoMovieRootSearch =
      AutoMovieGeometryIllinois.search(steep, 0, 2, 1e-15, 1);
    assert.equal(limitRefusal.success, false);
    if (!limitRefusal.success) {
      assert.equal(limitRefusal.value.type, "limit");
      if (limitRefusal.value.type === "limit") {
        assert.ok(limitRefusal.value.at >= 0 && limitRefusal.value.at <= 2);
        assert.ok(limitRefusal.value.low <= limitRefusal.value.high);
      }
    }
    const limitedRoot: number | null = AutoMovieGeometryIllinois.root(
      steep,
      0,
      2,
      1e-15,
      1,
    );
    assert.notEqual(limitedRoot, null);
    assert.ok(limitedRoot! >= 0 && limitedRoot! <= 2);
  });
});
