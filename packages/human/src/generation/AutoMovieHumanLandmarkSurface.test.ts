import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanLandmarkSurface } from "./AutoMovieHumanLandmarkSurface";

type V = [number, number, number];

const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const add = (a: readonly number[], b: readonly number[], s: number = 1): V => [a[0]! + s * b[0]!, a[1]! + s * b[1]!, a[2]! + s * b[2]!];

/** A tilted orthonormal frame: `e3` is the frame's normal. */
const [c1, s1, c2, s2] = [Math.cos(0.5), Math.sin(0.5), Math.cos(0.3), Math.sin(0.3)];
const E1: V = [c1, 0, -s1];
const E2: V = [s1 * s2, c2, c1 * s2];
const E3: V = [s1 * c2, -s2, c1 * c2];
const CENTRE: V = [40, 120, -15];

/** Landmarks about the centre at uneven phases and radii, standing `offs` off the frame's plane. */
function ring(offs: readonly number[]): V[] {
  const phases: number[] = [0.1, 1.0, 2.2, 3.1, 4.4, 5.5];
  return phases.map((phi: number, k: number): V => {
    const r: number = 30 + 6 * Math.sin(3 * k);
    return add(add(add(CENTRE, E1, r * Math.cos(phi)), E2, r * Math.sin(phi)), E3, offs[k]!);
  });
}

/**
 * A dividing surface through landmarks about a centre.
 *
 * Scenarios:
 *
 * 1. Coplanar landmarks give their own plane: the normal faces the far side,
 *    the origin is the centre on the plane, and a point's side is its signed
 *    distance from the plane.
 * 2. Landmarks off one plane lie on the surface, a point moved along the
 *    normal reads the distance it moved, and the far point reads far.
 * 3. A rigid motion of the centre, landmarks and points keeps every side.
 * 4. Too few landmarks, a centre on a landmark and two landmarks at one phase
 *    are refused.
 */
describe("AutoMovieHumanLandmarkSurface", (): void => {
  test("takes coplanar landmarks' own plane", (): void => {
    const toward: V = add(CENTRE, E3, -50);
    const surface = AutoMovieHumanLandmarkSurface.create(add(CENTRE, E3, 7), ring([0, 0, 0, 0, 0, 0]), toward);
    assert.ok(nclose(dot(surface.normal, E3), -1, 1e-9));
    assert.ok(nclose(Math.hypot(...add(surface.origin, CENTRE, -1)), 0, 1e-9));
    for (const p of [add(CENTRE, E1, 12), add(add(CENTRE, E2, -40), E3, 9), [0, 0, 0] as V])
      assert.ok(nclose(surface.side(p), -dot(add(p, CENTRE, -1), E3), 1e-9));
  });

  test("passes through every landmark and reads distance along its normal", (): void => {
    const landmarks: V[] = ring([3, -2, 5, 1, -4, 0.5]);
    const toward: V = add(CENTRE, E3, 80);
    const surface = AutoMovieHumanLandmarkSurface.create(CENTRE, landmarks, toward);
    assert.ok(dot(surface.normal, E3) > 0.9);
    for (const p of landmarks) {
      assert.ok(nclose(surface.side(p), 0, 1e-9));
      assert.ok(nclose(surface.side(add(p, surface.normal, 6)), 6, 1e-9));
      assert.ok(nclose(surface.side(add(p, surface.normal, -2.5)), -2.5, 1e-9));
    }
    assert.ok(surface.side(toward) > 0);
  });

  test("keeps every side under a rigid motion", (): void => {
    const [c, s] = [Math.cos(1.1), Math.sin(1.1)];
    const move = (p: readonly number[]): V => [c * p[0]! + s * p[2]! + 5, p[1]! - 30, -s * p[0]! + c * p[2]! + 60];
    const landmarks: V[] = ring([3, -2, 5, 1, -4, 0.5]);
    const toward: V = add(CENTRE, E3, 80);
    const surface = AutoMovieHumanLandmarkSurface.create(CENTRE, landmarks, toward);
    const moved = AutoMovieHumanLandmarkSurface.create(move(CENTRE), landmarks.map(move), move(toward));
    for (const p of [add(CENTRE, E1, 25), add(add(CENTRE, E2, -18), E3, 4), add(add(CENTRE, E1, -9), E3, -6)])
      assert.ok(nclose(moved.side(move(p)), surface.side(p), 1e-9));
  });

  test("refuses landmarks that cannot be charted", (): void => {
    // In the level plane z = 0 the chart is exact, so a coincidence reads exactly.
    const landmarks: V[] = [[30, 0, 0], [0, 25, 0], [-28, 0, 0], [0, -26, 0], [20, 20, 0]];
    const toward: V = [0, 0, 50];
    assert.throws(() => AutoMovieHumanLandmarkSurface.create([0, 0, 0], landmarks.slice(0, 2), toward), /at least three/u);
    assert.throws(() => AutoMovieHumanLandmarkSurface.create([30, 0, 0], landmarks, toward), /centre stands on a landmark/u);
    assert.throws(() => AutoMovieHumanLandmarkSurface.create([0, 0, 0], [...landmarks, [10, 10, 0]], toward), /one phase/u);
  });
});
