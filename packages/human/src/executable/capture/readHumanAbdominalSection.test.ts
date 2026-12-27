import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanAbdominalSection } from "./readHumanAbdominalSection";

test("a folded front can cover a material point without moving it in the hip frame", (): void => {
  const rest: IAutoMovieResolvedBone = {
    bone: "hips", worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: { x: 1, y: 0, z: 0, w: 0 }, localRotation: { x: 1, y: 0, z: 0, w: 0 },
  };
  const turned = { ...rest, worldPosition: { x: 5, y: 2, z: -3 }, worldRotation: { x: 0, y: 0, z: 1, w: 0 } };
  const positions: number[] = [];
  const indices: number[] = [];
  // Extrude a profile to both sides. The returning fold at y=1 has a
  // horizontal underside. A level above it meets the front three times.
  const profile = [[-1, 0], [1, 0], [1, 1.5], [2, 1.5], [2, 1], [3, 1], [3, 2], [-1, 2]] as const;
  for (const [i, [x, y]] of profile.entries()) {
    const a = 2 * i;
    const b = 2 * ((i + 1) % profile.length);
    positions.push(5 - x, 2 + y, -4, 5 - x, 2 + y, -2);
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const section = readHumanAbdominalSection(positions, indices, rest, turned, [0.5, 1, 1.25, 2.5]);
  // A change of frame and two edge interpolations on metre-scale points.
  for (const [i, x] of [1, 3, 3].entries()) {
    assert.ok(nclose(section.rows[i]!.front!.x, x, 1e-12));
    assert.ok(nclose(section.rows[i]!.back!.x, -1, 1e-12));
  }
  assert.equal(section.rows[3]!.front, null);
  assert.equal(section.rows[3]!.back, null);
  assert.ok(vclose(section.point(4), { x: 1, y: 1.5, z: 1 }, 1e-12));
  assert.ok(section.rows[2]!.front!.face >= 10);
});
