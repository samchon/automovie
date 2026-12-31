import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stackTestRings } from "../test/model/stackTestRings";
import { prepareSectionTravel } from "./prepareSectionTravel";

/** Nine numbers for each face of a stack of rectangles. */
const facesOf = (rings: Parameters<typeof stackTestRings>[0]): Float64Array => {
  const { positions, indices } = stackTestRings(rings);
  return Float64Array.from([...indices].flatMap((i) => positions.slice(3 * i, 3 * i + 3)));
};

/** Unit direction in the XY plane, off the Y axis by a sine of 3/5 and a cosine of 4/5. */
const LEANING: IAutoMovieVector3 = { x: 0.6, y: 0.8, z: 0 };

const UPRIGHT: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Two wide halves that meet in a waist, a shift to each side, and a widening foot. */
const BENT: Parameters<typeof stackTestRings>[0] = [
  [0, 0, 0.1, 0.05], [0.1, 0.05, 0.1, 0.05], [0.15, 0, 0.04, 0.05],
  [0.2, -0.05, 0.1, 0.02], [0.3, 0, 0.1, 0.05], [0.4, 0, 0.02, 0.09],
];

/** Integrate one section by the segments in which the faces cross its plane. */
function sectionAt(faces: Float64Array, normal: IAutoMovieVector3, height: number): {
  readonly center: readonly [number, number];
  /** Second moment per area about the origin along `a` times the normal plus `b` Z plus `c` times the third axis. */
  readonly second: (a: number, b: number, c: number) => number;
} {
  const sums: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  for (let at: number = 0; at < faces.length; at += 9) {
    const corners = [0, 3, 6].map((k) => {
      const [x, y, z]: readonly [number, number, number] = [faces[at + k]!, faces[at + k + 1]!, faces[at + k + 2]!];
      return { h: normal.x * x + normal.y * y - height, u: z, v: normal.y * x - normal.x * y };
    });
    const ends: { enter?: readonly [number, number]; leave?: readonly [number, number] } = {};
    for (const [i, from] of corners.entries()) {
      const to = corners[(i + 1) % 3]!;
      if (from.h < 0 === to.h < 0) continue;
      const way: number = from.h / (from.h - to.h);
      ends[from.h < 0 ? "leave" : "enter"] = [from.u + way * (to.u - from.u), from.v + way * (to.v - from.v)];
    }
    if (!ends.enter || !ends.leave) continue;
    const [[a, b], [c, d]] = [ends.enter, ends.leave];
    const twice: number = a * d - c * b;
    sums[0] += twice / 2;
    sums[1] += (a + c) * twice / 6;
    sums[2] += (b + d) * twice / 6;
    sums[3] += (a * a + a * c + c * c) * twice / 12;
    sums[4] += (2 * a * b + a * d + c * b + 2 * c * d) * twice / 24;
    sums[5] += (b * b + b * d + d * d) * twice / 12;
  }
  const [area, ...moments] = sums;
  assert.ok(area > 0);
  const [u, v, uu, uv, vv]: readonly number[] = moments.map((moment) => moment / area);
  return {
    center: [u!, v!],
    second: (a, b, c) => a * a * height * height + 2 * a * height * (b * u! + c * v!) +
      b * b * uu! + 2 * b * c * uv! + c * c * vv!,
  };
}

test("no two sections of a span differ by more than its bound, upright and leaning", (): void => {
  const faces: Float64Array = facesOf(BENT);
  const reach: number = Math.hypot(0.15, 0.4, 0.09);
  const half: number = Math.SQRT1_2;
  const directions = [
    [1, 0, 0], [0, 1, 0], [0, 0, 1], [half, half, 0], [half, 0, half], [half, 0, -half], [0, half, half],
  ] as const;
  for (const normal of [UPRIGHT, LEANING]) {
    const travel = prepareSectionTravel(faces, normal, { x: 0, y: 0, z: 0 }, reach);
    const heights: number[] = [];
    for (let at: number = 0; at < faces.length; at += 3)
      heights.push(normal.x * faces[at]! + normal.y * faces[at + 1]!);
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    const place = (share: number): number => low + (high - low) * share;
    let [moved, turned]: [number, number] = [0, 0];
    for (const parts of [3, 10, 37])
      for (let i: number = 0; i < parts; ++i) {
        const bound = travel(place(i / parts), place((i + 1) / parts));
        const sections = Array.from({ length: 24 }, (_, k) =>
          sectionAt(faces, normal, place((i + (k + 0.5) / 24) / parts)));
        for (const [k, one] of sections.entries())
          for (const other of sections.slice(k + 1)) {
            const apart: number = Math.hypot(one.center[0] - other.center[0], one.center[1] - other.center[1]);
            assert.ok(apart <= bound.center + 1e-9, `${parts} ${i}: ${apart} beyond ${bound.center}`);
            moved = Math.max(moved, apart);
            for (const [a, b, c] of directions) {
              const change: number = Math.abs(one.second(a, b, c) - other.second(a, b, c));
              assert.ok(change <= bound.second + 1e-9, `${parts} ${i}: ${change} beyond ${bound.second}`);
              turned = Math.max(turned, change);
            }
          }
      }
    assert.ok(moved > 0.05 && turned > 0.005, `${moved} ${turned}`);
  }
});

test("a section that goes aside and returns is seen, and a straight room has none", (): void => {
  const bent = prepareSectionTravel(facesOf([
    [0, 0, 0.1, 0.05], [0.1, 0, 0.1, 0.05], [0.125, 0.05, 0.1, 0.05],
    [0.175, -0.05, 0.1, 0.05], [0.2, 0, 0.1, 0.05], [0.4, 0, 0.1, 0.05],
  ]), UPRIGHT, { x: 0, y: 0.2, z: 0 }, Math.hypot(0.15, 0.2, 0.05));
  // Both ends of the span have their center in the middle of the room.
  assert.ok(Math.abs(bent(0.1, 0.2).center - 0.1) <= 1e-12);
  assert.ok(Math.abs(bent(0.11, 0.115).center - 0.01) <= 1e-12);
  assert.ok(bent(0.2, 0.4).center <= 1e-12);
  // Nothing lies outside the room or between two equal heights.
  assert.deepEqual([bent(0.5, 0.6), bent(0.3, 0.3)].map(({ center }) => center), [0, 0]);
  const straight = prepareSectionTravel(facesOf([[-0.2, 0, 0.1, 0.05], [0.2, 0, 0.1, 0.05]]),
    UPRIGHT, { x: 0, y: 0, z: 0 }, Math.hypot(0.1, 0.2, 0.05));
  // Only the square of the height changes, from nothing in the middle to 0.1 m squared.
  assert.ok(straight(-0.1, 0.05).center <= 1e-12);
  assert.ok(Math.abs(straight(-0.1, 0.05).second - 0.01) <= 1e-12);
});
