import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthArchPoint } from "./IHumanMouthArchPoint";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchFrame } from "./humanMouthArchFrame";
import { humanMouthArchLine } from "./humanMouthArchLine";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

const ARCH: IHumanMouthArch.IArch = { width: 56, depth: 44 };

test.each([16, 32])("Pass existing quarter frames into subdivided mouth arch intervals for %i arches", (count) => {
  let calls = 0;
  let unique = 0;
  for (let i = 0; i < count; ++i) {
    const original = ARCH.depth + i / 100;
    for (const depth of [original, 0, original]) {
      const arch = { width: ARCH.width, depth };
      const line = humanMouthArchLine({
        width: arch.width,
        get depth() {
          ++calls;
          return depth;
        },
      }, 0, 0.03);
      assert.equal(line.at(-1)!.origin, arch.width / 2);
      if (!depth) assert.equal(line.length, 2);
      unique += 5 + 4 * (line.length - 2);
      for (const [j, point] of line.entries()) {
        assert.deepEqual(point, { origin: point.origin, ...humanMouthArchFrame(arch, point.origin, 0) });
        if (!j || !depth) continue;
        const from = line[j - 1]!;
        const dx = point.lateral - from.lateral;
        const dy = point.depth - from.depth;
        assert.ok(dx > 0 && dy < 0);
        // The beta curve is concave and decreasing. Its greatest normal
        // distance lies where its slope equals the chord's. Bracket that
        // place and bound the whole interval by the enclosing rectangle.
        let lo = from.lateral;
        let hi = point.lateral;
        for (let step = 0; step < 40; ++step) {
          const mid = (lo + hi) / 2;
          const s = mid / arch.width;
          const slope = -1.6 * 3.0314 * depth * s / (arch.width * Math.pow(0.25 - s * s, 0.2));
          if (slope * dx > dy) lo = mid;
          else hi = mid;
        }
        const top = 3.0314 * depth * Math.pow(0.25 - (lo / arch.width) ** 2, 0.8);
        const bound = (dx * (top - from.depth) - dy * (hi - from.lateral)) / Math.hypot(dx, dy);
        assert.ok(bound <= 0.03, String(bound));
      }
    }
  }
  // One depth read for height and one for slope in each frame.
  assert.equal(calls, 2 * unique);
});

test("an arch without depth is a straight line that a walk follows past its end", () => {
  const lengths: number[] = [0, 0.003, 0.003, 5, 19.99, 21, 29];
  for (const inset of [0, 2]) {
    const points: IHumanMouthArchStep[] = humanMouthArchWalk({ width: 40, depth: 0 }, lengths, inset, 0.03);
    assert.equal(points.length, lengths.length);
    for (const [i, point] of points.entries()) {
      assert.ok(Math.abs(point.lateral - lengths[i]!) < 1e-13);
      assert.equal(point.depth, -inset || 0);
      assert.deepEqual(point.along, [1, 0]);
      assert.equal(point.out[1], 1);
    }
    points[1]!.along[0] = 0;
    assert.equal(points[2]!.along[0], 1);
  }
});

test("every chord keeps to the curve within the accuracy", () => {
  for (const inset of [0, 3])
    for (const accuracy of [0.3, 0.03, 0.003]) {
      const line: IHumanMouthArchPoint[] = humanMouthArchLine(ARCH, inset, accuracy);
      for (const [i, to] of line.slice(1).entries()) {
        const from: IHumanMouthArchPoint = line[i]!;
        const [x, y] = [to.lateral - from.lateral, to.depth - from.depth];
        for (const share of [0.25, 0.5, 0.75]) {
          const at: IHumanMouthArchStep = humanMouthArchFrame(ARCH, from.origin + share * (to.origin - from.origin), inset);
          const away: number = Math.abs((at.lateral - from.lateral) * y - (at.depth - from.depth) * x) / AutoMovieGeometryMath.hypot(x, y);
          // The greatest distance of a bend that changes along the chord lies beside its middle.
          assert.ok(away <= 1.5 * accuracy, `${away} mm at ${at.lateral}`);
        }
      }
    }
});

test("an arch of half the size at half the accuracy has as many chords, each of half the length", () => {
  const whole: IHumanMouthArchPoint[] = humanMouthArchLine(ARCH, 3, 0.03);
  const half: IHumanMouthArchPoint[] = humanMouthArchLine({ width: ARCH.width / 2, depth: ARCH.depth / 2 }, 1.5, 0.015);
  assert.equal(half.length, whole.length);
  half.forEach(({ lateral, depth }, i) => {
    assert.ok(Math.abs(2 * lateral - whole[i]!.lateral) < 1e-12);
    assert.ok(Math.abs(2 * depth - whole[i]!.depth) < 1e-12);
  });
  assert.ok(humanMouthArchLine(ARCH, 3, 0.003).length > 2 * whole.length);
});

test("an arch runs straight back at its end, and an inset curve goes on there", () => {
  const { along, out } = humanMouthArchFrame(ARCH, ARCH.width / 2, 0);
  assert.deepEqual([along, out], [[0, -1], [1, 0]]);
  const line: IHumanMouthArchPoint[] = humanMouthArchLine(ARCH, 3, 0.03);
  const length: number = line.slice(1).reduce((sum, { lateral, depth }, i) =>
    sum + AutoMovieGeometryMath.hypot(lateral - line[i]!.lateral, depth - line[i]!.depth), 0);
  const [end, past] = humanMouthArchWalk(ARCH, [length, length + 5], 3, 0.03) as [IHumanMouthArchStep, IHumanMouthArchStep];
  assert.ok(Math.abs(AutoMovieGeometryMath.hypot(past.lateral - end.lateral, past.depth - end.depth) - 5) < 1e-9);
  assert.ok(past.depth < end.depth - 4.9);
});
