import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointHullDistance } from "./preparePointHullDistance";

describe("preparePointHullDistance", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const distance = preparePointHullDistance([p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);

  test("projects onto segments whose squared length overflows or vanishes", () => {
    for (const h of [Number.MIN_VALUE, 1e-200, 1e200, Number.MAX_VALUE]) {
      const read = preparePointHullDistance([p(-h, 0), p(h, 0)]);
      assert.equal(read(p(0, h)), h);
      assert.equal(read(p(h, 0)), 0);
      assert.equal(read(p(0, 1)), 1);
    }
  });

  test("is zero inside and the boundary distance outside", () => {
    assert.equal(distance(p(1, 1)), 0);
    assert.equal(distance(p(5, 1)), 3);
    // Beyond a corner: the 3-4-5 triangle.
    assert.equal(distance(p(5, 6)), 5);
  });

  test("measures to the vertex or segment of a small hull, Infinity for none", () => {
    assert.equal(preparePointHullDistance([p(1, 1)])(p(4, 5)), 5);
    assert.equal(preparePointHullDistance([p(0, 0), p(2, 0)])(p(1, 3)), 3);
    assert.equal(preparePointHullDistance([])(p(0, 0)), Infinity);
  });

  test("evaluates exterior distance in one pass over facing edges only", () => {
    const sides: number = 24;
    const ring: IAutoMovieVector3[] = Array.from({ length: sides }, (_, i) => {
      const a: number = (2 * Math.PI * i) / sides;
      return { x: Math.cos(a), y: 0, z: Math.sin(a) };
    });
    const dist = preparePointHullDistance(ring);
    let xReads: number = 0;
    const query: IAutoMovieVector3 = {
      get x(): number {
        ++xReads;
        return 5;
      },
      y: 0,
      z: 0,
    };
    const d: number = dist(query);
    assert.ok(Math.abs(d - 4) < 1e-12, `expected distance 4, got ${d}`);
    // Old preparePointHullDistance scanned all 24 edges in inside() plus all 24 edges in closest() (> 70 point.x reads);
    // single-pass pruning reads point.x once per query (<= 4 reads).
    assert.ok(xReads <= 4, `expected <= 4 point.x reads, got ${xReads}`);
  });

  test("limits a 64-gon point query to one final norm with overflow/underflow-safe scaling (#8178)", () => {
    const buildRing = (scale: number): IAutoMovieVector3[] =>
      Array.from({ length: 64 }, (_, i) => {
        const a: number = (2 * Math.PI * i) / 64;
        return { x: scale * Math.cos(a), y: 0, z: scale * Math.sin(a) };
      });
    for (const scale of [1, 1e200, 1e-200]) {
      const dist = preparePointHullDistance(buildRing(scale));
      let sqrtCalls: number = 0;
      const origSqrt = Math.sqrt;
      Math.sqrt = (value: number): number => {
        ++sqrtCalls;
        return origSqrt(value);
      };
      let d: number;
      try {
        d = dist({ x: 4 * scale, y: 0, z: 3 * scale });
      } finally {
        Math.sqrt = origSqrt;
      }
      // Query at (4s, 3s) has norm 5s from the origin; distance to the regular 64-gon of radius s
      // lies within [4s, 4s + s*(1 - cos(pi/64))] and requires at most 1 final sqrt across all 64 edges.
      assert.ok(
        d >= 4 * scale - 1e-12 * scale && d <= 4.002 * scale,
        `scale=${scale}: expected ~${4 * scale}, got ${d}`,
      );
      assert.ok(
        sqrtCalls <= 1,
        `scale=${scale}: expected <= 1 final norm sqrt call across 64 edges, got ${sqrtCalls}`,
      );
    }
  });
});
