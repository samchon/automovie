import assert from "node:assert/strict";

import type { IAutoMovieVector2 } from "@automovie/interface";
import { test } from "vitest";

import { admitHumanSketchSpan } from "./admitHumanSketchSpan";
import { fitHumanStationSketch } from "./fitHumanStationSketch";

test("a chord certificate rejects a bulge between matching endpoints", (): void => {
  const a: IAutoMovieVector2 = { x: 0, y: 0 };
  const b: IAutoMovieVector2 = { x: 1, y: 0 };
  assert.ok(admitHumanSketchSpan([a, a, b, b], [a, b], [0, 1]));
  assert.equal(admitHumanSketchSpan([a, { x: 0, y: 0.001 }, b, b], [a, b], [0, 1]), false);
  assert.ok(admitHumanSketchSpan([a, { x: 1 / 3, y: 0 }, { x: 2 / 3, y: 0 }, b],
    [a, { x: 0.5, y: 0 }, b], [0, 0.5, 1]));
});

test("a smooth survey compresses to a closed chain with ordered triangle provenance", (): void => {
  const points: IAutoMovieVector2[] = Array.from({ length: 128 }, (_, i: number): IAutoMovieVector2 => ({
    x: 0.05 * Math.cos(2 * Math.PI * i / 128), y: 0.05 * Math.sin(2 * Math.PI * i / 128),
  }));
  const faces: number[] = points.map((_, i: number): number => i);
  const spans: ReturnType<typeof fitHumanStationSketch> = fitHumanStationSketch({ points, faces });
  assert.ok(spans.length < points.length);
  for (const [i, span] of spans.entries()) {
    const next = spans[(i + 1) % spans.length]!;
    assert.equal((span.lastFace + 1) % points.length, next.firstFace);
    assert.deepEqual(span.control[3], next.control[0]);
    const a: IAutoMovieVector2 = span.control[2]!;
    const b: IAutoMovieVector2 = next.control[0]!;
    const c: IAutoMovieVector2 = next.control[1]!;
    assert.ok((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) > 0);
  }
  assert.throws(() => fitHumanStationSketch({ points: [points[0]!, points[0]!, points[1]!], faces: [0, 1, 2] }));
});
