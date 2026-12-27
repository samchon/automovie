import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pointHumanBust } from "./pointHumanBust";

/** A circle seen from a point beside and behind its middle, so its foremost point stands as far aside as the middle does. */
const circle = (aside: number, behind: number, radius: number): number[] => Array.from({ length: 360 }, (_, degree) => {
  const turn: number = degree * Math.PI / 180;
  const along: number = aside * AutoMovieGeometryMath.cos(turn) + behind * AutoMovieGeometryMath.sin(turn);
  const off: number = behind * AutoMovieGeometryMath.cos(turn) - aside * AutoMovieGeometryMath.sin(turn);
  return along + Math.sqrt(radius * radius - off * off);
});

test.each([[30, 20], [47.3, 10], [12, 35]])("the bust point stands where the skin is foremost, %s beside the median", (aside, behind): void => {
  const read: number = pointHumanBust(circle(aside, behind, 60));
  assert.ok(Math.abs(read - aside) < 0.05, `${read} for ${aside}`);
});

test("a chest that is foremost on the median has its point there", (): void => {
  assert.ok(Math.abs(pointHumanBust(circle(0, 0, 100))) < 0.05);
});

test("a crest inside the last half degree can beat a separate sampled crest", () => {
  const radius = (angle: number): number => {
    assert.ok(angle >= 0 && angle <= 90);
    if (angle < 30) return 100;
    const first = angle - 48;
    const last = angle - 89.8;
    return Math.max(50, 130 - first * first, 130.02 - last * last) /
      AutoMovieGeometryMath.sin(angle * Math.PI / 180);
  };
  const sampled = Array.from({ length: 91 }, (_, angle) => radius(angle));
  const expected = radius(89.8) * AutoMovieGeometryMath.cos(89.8 * Math.PI / 180);
  assert.ok(Math.abs(pointHumanBust(sampled) - expected) < 0.05);
  assert.ok(Math.abs(pointHumanBust(sampled, radius) - expected) < 1e-6);
});

// The local maximum at 48 degrees beats both samples at 70 and 71.
// The other, 0.45 degrees off a ray, actually stands 0.1 mm farther out.
test.each([false, true])("compares separate crests with the median foremost %s", (median) => {
  const radius = (angle: number): number => {
    if (angle < 30) return 100;
    const first = angle - 48;
    const other = angle - 70.45;
    const centre = 90 - angle;
    const front = Math.max(50, 130 - first * first, 130.1 - other * other,
      (median ? 130.2 : 129) - centre * centre);
    return front / AutoMovieGeometryMath.sin(angle * Math.PI / 180);
  };
  const sampled = Array.from({ length: 91 }, (_, angle) => radius(angle));
  const turn = 70.45 * Math.PI / 180;
  const expected = median ? 0 : 130.1 * AutoMovieGeometryMath.cos(turn) / AutoMovieGeometryMath.sin(turn);
  assert.ok(Math.abs(pointHumanBust(sampled) - expected) < 0.05);
  assert.ok(Math.abs(pointHumanBust(sampled, radius) - expected) < 1e-6);
});
