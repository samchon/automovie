import { vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareShoulderRadialPath } from "./prepareShoulderRadialPath";

/** A paired rise keeps the wrists apart without shortening either arm. */
test("keeps a paired rise inside the lateral span of the endpoints", (): void => {
  const from: IAutoMovieVector3 = { x: -0.06, y: -0.56, z: -0.02 };
  const to: IAutoMovieVector3 = { x: 0.10, y: 0.20, z: 0.09 };
  const path: ReturnType<typeof prepareShoulderRadialPath> = prepareShoulderRadialPath(from, to, { x: 0, y: 0, z: 1 }, true);
  const start: number = Math.hypot(from.x, from.y, from.z);
  const end: number = Math.hypot(to.x, to.y, to.z);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const p: IAutoMovieVector3 = path(u);
    assert.ok(p.x >= from.x && p.x <= to.x);
    const reach: number = start + u * (end - start);
    assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - reach) <= 4 * Number.EPSILON);
  }
});

/** Opposite lateral endpoints leave the front of the body as the pole. */
test("crosses the midline in front without folding to the shoulder", (): void => {
  const path: ReturnType<typeof prepareShoulderRadialPath> = prepareShoulderRadialPath(
    { x: -0.5, y: 0, z: 0 },
    { x: 0.5, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    true,
  );
  // The midpoint, reach and unit pole are exactly representable.
  assert.ok(vclose(path(0.5), { x: 0, y: 0, z: 0.5 }, 0));
});

/** The radial sweep maintains reach as an arm rises from beside the body. */
test("sweeps the wrist forward at its authored shoulder distance", (): void => {
  const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const reach: ReturnType<typeof prepareShoulderRadialPath> = prepareShoulderRadialPath({ x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 0.5 }, ahead);
  const halfway: IAutoMovieVector3 = reach(0.5);
  const projection: number = 0.75 / Math.SQRT2;
  assert.ok(Math.abs(halfway.y + projection) < 1e-12);
  assert.ok(Math.abs(halfway.z - projection) < 1e-12);
  const overhead: IAutoMovieVector3 = prepareShoulderRadialPath({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 }, ahead)(0.5);
  assert.ok(Math.abs(overhead.y) < 1e-12 && Math.abs(overhead.z - 1) < 1e-12);
});
