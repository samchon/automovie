import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointHullDistance } from "./preparePointHullDistance";

describe("preparePointHullDistance", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const distance = preparePointHullDistance([p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);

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
});
