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

test("hull-pruned fitSingle matches the 8-corner box on a dense interior cloud and reads each point once", (): void => {
  const corners: IAutoMovieVector3[] = box({ x: 1.4, y: 0.9, z: 0.6 }, 0.45);
  const expected: IAutoMovieResolvedCamera = solve(corners);
  const cloud: IAutoMovieVector3[] = [...corners];
  for (let i: number = 0; i < 192; ++i) {
    const u: number = ((i * 37) % 100) / 100 - 0.5;
    const v: number = ((i * 53) % 100) / 100 - 0.5;
    const w: number = ((i * 71) % 100) / 100 - 0.5;
    cloud.push(
      AutoMovieGeometryQuaternion.rotateVector(
        { x: 0, y: Math.sin(0.45 / 2), z: 0, w: Math.cos(0.45 / 2) },
        { x: u * 1.4, y: v * 0.9, z: w * 0.6 },
      ),
    );
  }
  let coordReads: number = 0;
  const tracked: IAutoMovieVector3[] = cloud.map((p): IAutoMovieVector3 => ({
    get x(): number { ++coordReads; return p.x; },
    get y(): number { ++coordReads; return p.y; },
    get z(): number { ++coordReads; return p.z; },
  }));
  const actual: IAutoMovieResolvedCamera = solve(tracked);
  assert.equal(coordReads, cloud.length * 3);
  assert.ok(
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(actual.position, expected.position),
    ) < 1e-12,
  );

  // Positive control: pushing one exterior point outward moves the fitted camera.
  const expanded: IAutoMovieVector3[] = [
    ...cloud,
    { x: 0, y: 2.5, z: 0 },
  ];
  const moved: IAutoMovieResolvedCamera = solve(expanded);
  assert.ok(
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(moved.position, actual.position),
    ) > 0.5,
  );
});
