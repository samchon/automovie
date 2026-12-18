import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { parameterizeSweepSection } from "./parameterizeSweepSection";
import { prepareSketchSection } from "./prepareSketchSection";
import { sampleSketchSection } from "./sampleSketchSection";
import { sampleSweepSection } from "./sampleSweepSection";

function circle(radius: number): IAutoMovieSweepSectionSketch {
  const weight: number = Math.cos(Math.PI / 4);
  const points = [
    { x: radius, y: 0 },
    { x: 0, y: radius },
    { x: -radius, y: 0 },
    { x: 0, y: -radius },
  ];
  return {
    type: "sketch",
    segments: points.map((p0, i) => ({
      kind: "conic" as const,
      p0,
      p1: {
        x: points[i]!.x + points[(i + 1) % 4]!.x,
        y: points[i]!.y + points[(i + 1) % 4]!.y,
      },
      p2: points[(i + 1) % 4]!,
      weight,
    })),
  };
}

function square(size: number): IAutoMovieSweepSectionSketch {
  const points = [
    { x: 0, y: 0 },
    { x: size, y: 0 },
    { x: size, y: size },
    { x: 0, y: size },
  ];
  return {
    type: "sketch",
    parameterization: "segment",
    segments: points.map((p0, i) => ({
      kind: "line" as const,
      p0,
      p1: points[(i + 1) % 4]!,
      startSharpness: Infinity,
    })),
  };
}

function bean(): IAutoMovieSweepSectionSketch {
  return {
    type: "sketch",
    parameterization: "segment",
    segments: [
      {
        kind: "cubic",
        p0: { x: 0, y: 0 },
        p1: { x: 0.2, y: 0.6 },
        p2: { x: 0.8, y: -0.4 },
        p3: { x: 1, y: 0 },
      },
      {
        kind: "cubic",
        p0: { x: 1, y: 0 },
        p1: { x: 0.8, y: 0.5 },
        p2: { x: 0.2, y: 0.5 },
        p3: { x: 0, y: 0 },
      },
    ],
  };
}

describe("sampleSketchSection", () => {
  test("draws a rational-conic circle with exact circumference and points", () => {
    const radius: number = 0.37;
    const section = circle(radius);
    let perimeter: number = 0;
    const steps: number = 2000;
    let previous = sampleSketchSection(section, 0);
    for (let i: number = 1; i <= steps; ++i) {
      const next = sampleSketchSection(section, i / steps);
      const middle = sampleSketchSection(section, (i - 0.5) / steps);
      perimeter +=
        (1 / (6 * steps)) *
        (Math.hypot(previous.dx, previous.dy) +
          4 * Math.hypot(middle.dx, middle.dy) +
          Math.hypot(next.dx, next.dy));
      previous = next;
    }
    assert.ok(Math.abs(perimeter - 2 * Math.PI * radius) <= 1e-9);
    for (let i: number = 0; i < 40; ++i) {
      const sample = sampleSketchSection(section, i / 40);
      assert.ok(Math.abs(Math.hypot(sample.x, sample.y) - radius) <= 1e-12);
    }
    const curve = parameterizeSweepSection(section);
    const at = curve.point(0.125);
    const direct = sampleSketchSection(section, 0.125);
    assert.ok(Math.abs(at.x - direct.x) <= 1e-15 && Math.abs(at.y - direct.y) <= 1e-15);
  });

  test("keeps sharp square knots and concave cubic inflections", () => {
    const box = square(2);
    const corner = sampleSketchSection(box, 0.25);
    assert.deepEqual([corner.x, corner.y, corner.sharpness], [2, 0, Infinity]);
    assert.ok(Math.abs(sampleSketchSection(box, 0.125).x - 1) <= 1e-12);
    const curved = bean();
    assert.ok(Math.abs(sampleSketchSection(curved, 0).x) <= 1e-12);
    const middle = sampleSketchSection(curved, 0.25);
    // First cubic at t = 1/2 is (P0 + 3 P1 + 3 P2 + P3) / 8.
    assert.ok(
      Math.abs(middle.x - (0 + 3 * 0.2 + 3 * 0.8 + 1) / 8) <= 1e-12 &&
        Math.abs(middle.y - (0 + 3 * 0.6 + 3 * -0.4 + 0) / 8) <= 1e-12,
    );
    // Derivative at the same parameter follows the analytic cubic formula.
    const t = 0.5;
    const dx = 3 * (1 - t) ** 2 * (0.2 - 0) + 6 * (1 - t) * t * (0.8 - 0.2) + 3 * t ** 2 * (1 - 0.8);
    const dy = 3 * (1 - t) ** 2 * (0.6 - 0) + 6 * (1 - t) * t * (-0.4 - 0.6) + 3 * t ** 2 * (0 - -0.4);
    assert.ok(Math.abs(middle.dx - 2 * dx) <= 1e-12 && Math.abs(middle.dy - 2 * dy) <= 1e-12);
  });

  test("allocates unequal segments by arc length or equally by segment", () => {
    const section: IAutoMovieSweepSectionSketch = {
      type: "sketch",
      segments: [
        { kind: "line", p0: { x: 0, y: 0 }, p1: { x: 2, y: 0 } },
        { kind: "line", p0: { x: 2, y: 0 }, p1: { x: 2, y: 1 } },
        { kind: "line", p0: { x: 2, y: 1 }, p1: { x: 0, y: 1 } },
        { kind: "line", p0: { x: 0, y: 1 }, p1: { x: 0, y: 0 } },
      ],
    };
    const byArc = sampleSketchSection(section, 1 / 3);
    assert.ok(Math.abs(byArc.x - 2) <= 1e-12 && Math.abs(byArc.y - 0) <= 1e-12);
    const bySegment = sampleSketchSection(
      { ...section, parameterization: "segment" },
      0.125,
    );
    assert.ok(Math.abs(bySegment.x - 1) <= 1e-12 && Math.abs(bySegment.y - 0) <= 1e-12);
  });

  test("samples a sketch circle in both sweep correspondence modes", () => {
    const radius: number = 0.43;
    const section = circle(radius);
    const radii: number[] = sampleSweepSection({ section, count: 12 });
    assert.ok(radii.every((value) => Math.abs(value - radius) <= 1e-12));
    const compiled = parameterizeSweepSection(section);
    for (let i: number = 0; i < 16; ++i) {
      const point = compiled.point(i / 16);
      assert.ok(Math.abs(Math.hypot(point.x, point.y) - radius) <= 1e-12);
    }
  });

  test("is deterministic, wraps v and refuses open or nonpositive-weight loops", () => {
    const section = circle(1);
    const prepared = prepareSketchSection(section);
    for (let i: number = 0; i < 20; ++i) {
      const v = i / 20;
      const first = sampleSketchSection(section, v);
      assert.deepEqual(prepared.sample(v), first);
      assert.deepEqual(sampleSketchSection(section, v), first);
      const wrapped = sampleSketchSection(section, v + 3);
      for (const key of ["x", "y", "dx", "dy"] as const)
        assert.ok(Math.abs(wrapped[key] - first[key]) <= 1e-12, key);
    }
    assert.throws(() => sampleSketchSection(section, NaN), /finite/);
    assert.throws(
      () =>
        sampleSketchSection(
          {
            type: "sketch",
            segments: [
              { kind: "line", p0: { x: 0, y: 0 }, p1: { x: 1, y: 0 } },
              { kind: "line", p0: { x: 1, y: 0 }, p1: { x: 0, y: 0.1 } },
            ],
          },
          0.5,
        ),
      /does not close/,
    );
    const circleSections = circle(1).segments;
    const badWeight = circleSections.map((segment, i) =>
      i === 0 && segment.kind === "conic"
        ? { ...segment, weight: 0 }
        : segment,
    );
    assert.throws(
      () => sampleSketchSection({ type: "sketch", segments: badWeight }, 0),
      /weight must be positive/,
    );
  });
});
