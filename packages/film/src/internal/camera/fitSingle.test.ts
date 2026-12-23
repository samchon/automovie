import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitSingle } from "./fitSingle";
import { picturePoint } from "./picturePoint";
import { prepareSingle } from "./prepareSingle";

const projection: IAutoMovieFilmView.IProjection = {
  left: -0.09, right: 0.11, top: 0.05, bottom: -0.06, near: 0.1, far: 1e4,
};
const goal: Parameters<typeof prepareSingle>[1] = {
  top: 0.1, bottom: 0.9, point: { x: 0.4, y: 1 / 3 }, bearing: { x: 0.3, y: 0.2, z: 1 },
};

/** Corners of a box of the given half sizes, turned about the up axis. */
function box(half: IAutoMovieVector3, turn: number): IAutoMovieVector3[] {
  const rotation: IAutoMovieQuaternion = { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) };
  return [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x: x * half.x, y: y * half.y, z: z * half.z }))));
}

function solve(points: readonly IAutoMovieVector3[]): IAutoMovieResolvedCamera {
  const gate: ReturnType<typeof prepareSingle> = prepareSingle(projection, goal);
  assert.ok(gate);
  const camera: IAutoMovieResolvedCamera | null = fitSingle({ points, projection }, gate);
  assert.ok(camera);
  return camera;
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} is not ${expected}`);
}

// A person, a horse and a goods wagon that is wider than the picture.
for (const [name, half] of [
  ["person", { x: 0.3, y: 0.9, z: 0.2 }],
  ["horse", { x: 1.2, y: 0.8, z: 0.3 }],
  ["wagon", { x: 10, y: 2, z: 1.5 }],
] as const)
  test(`a ${name} at any turn touches both edges and is centred on its column`, (): void => {
    for (let step: number = 0; step < 24; ++step) {
      const points: IAutoMovieVector3[] = box(half, step * Math.PI / 12 + 0.01);
      const camera: IAutoMovieResolvedCamera = solve(points);
      const seen: IAutoMovieVector2[] = points.map((point): IAutoMovieVector2 => {
        const at: IAutoMovieVector2 | null = picturePoint({ camera, projection }, point);
        assert.ok(at);
        return at;
      });
      near(Math.min(...seen.map(({ y }): number => y)), goal.top);
      near(Math.max(...seen.map(({ y }): number => y)), goal.bottom);
      const xs: number[] = seen.map(({ x }): number => x);
      near(Math.min(...xs) + Math.max(...xs), 2 * goal.point.x);
    }
  });

test("the last bit of a point moves the camera by no more than rounding", (): void => {
  const points: IAutoMovieVector3[] = box({ x: 1, y: 1, z: 0.5 }, 0.7);
  const camera: IAutoMovieResolvedCamera = solve(points);
  for (let i: number = 0; i < points.length; ++i) {
    const moved: IAutoMovieResolvedCamera = solve(points.map((point, j): IAutoMovieVector3 =>
      i === j ? { ...point, z: point.z + 2 ** -51 } : point));
    assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(moved.position, camera.position)) < 1e-12);
  }
});
