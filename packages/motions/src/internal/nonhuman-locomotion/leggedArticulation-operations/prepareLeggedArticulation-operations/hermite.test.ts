import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISegment } from "./ISegment";
import { hermite } from "./hermite";

function at(segment: ISegment, t: number): IAutoMovieVector3 {
  const read = (key: "x" | "y" | "z"): number =>
    segment.a[key] + t * (segment.b[key] + t * (segment.c[key] + t * segment.d[key]));
  return { x: read("x"), y: read("y"), z: read("z") };
}

function rate(segment: ISegment, t: number): IAutoMovieVector3 {
  const read = (key: "x" | "y" | "z"): number =>
    segment.b[key] + t * (2 * segment.c[key] + 3 * t * segment.d[key]);
  return { x: read("x"), y: read("y"), z: read("z") };
}

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(a[key] - b[key]) <= 1e-12);
}

describe("hermite", () => {
  const p0: IAutoMovieVector3 = { x: 1, y: -2, z: 0.5 };
  const v0: IAutoMovieVector3 = { x: 0.3, y: 0, z: -1 };
  const p1: IAutoMovieVector3 = { x: -0.5, y: 4, z: 2 };
  const v1: IAutoMovieVector3 = { x: 2, y: -1, z: 0 };
  const T: number = 0.8;

  test("passes through both end points with both end rates", () => {
    const segment = hermite(p0, v0, p1, v1, T);
    close(at(segment, 0), p0);
    close(rate(segment, 0), v0);
    close(at(segment, T), p1);
    close(rate(segment, T), v1);
  });

  test("is the straight line when both end rates are the chord's rate", () => {
    // A chord of (2, 0, 0) over 2 s at 1 m/s at both ends is linear: no c, d.
    // Either signed zero is the same coefficient.
    const chord = hermite({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 2);
    assert.ok(chord.c.x === 0);
    assert.ok(chord.d.x === 0);
  });

  test("gives the smoothstep cubic between two stops", () => {
    // From 0 to 1 in 1 s at rest: 3t^2 - 2t^3.
    const step = hermite({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1);
    assert.equal(step.c.x, 3);
    assert.equal(step.d.x, -2);
  });
});
