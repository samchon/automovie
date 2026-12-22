import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stripGltfTrackByShellError } from "./stripGltfTrackByShellError";

describe("stripGltfTrackByShellError (ACL shell-point keyframe stripping)", (): void => {
  test("strips collinear linear/SLERP interior keys down to endpoints while certifying shell error <= tolerance", (): void => {
    const count: number = 9;
    const times: number[] = Array.from(
      { length: count },
      (_, i: number): number => i * 0.125,
    );
    const qStart = { x: 0, y: 0, z: 0, w: 1 };
    const qEnd = AutoMovieGeometryQuaternion.fromAxisAngleVector({
      x: 0,
      y: Math.PI / 2,
      z: 0,
    });
    const slerpToEnd = AutoMovieGeometryQuaternion.prepareSlerp(qStart, qEnd);
    const poses: IAutoMovieRigidTransform[][] = times.map((t: number) => [
      {
        position: { x: t * 2, y: 0.5, z: -t },
        rotation: slerpToEnd(t),
      },
    ]);

    const stripped = stripGltfTrackByShellError({
      times,
      poses,
      shellRadii: [0.35],
      toleranceMetres: 1e-4,
    });
    assert.deepEqual(stripped.keptIndices, [0, count - 1]);
    assert.ok(stripped.maxErrorMetres <= 1e-4);
  });

  test("retains high-curvature interior keys and explicitly pinned seam indices", (): void => {
    const times: number[] = [0, 0.25, 0.5, 0.75, 1];
    const q0 = { x: 0, y: 0, z: 0, w: 1 };
    const qPeak = AutoMovieGeometryQuaternion.fromAxisAngleVector({
      x: 0.5,
      y: 0,
      z: 0,
    });
    const poses: IAutoMovieRigidTransform[][] = [
      [{ position: { x: 0, y: 0, z: 0 }, rotation: q0 }],
      [{ position: { x: 0, y: 0.05, z: 0 }, rotation: q0 }],
      [{ position: { x: 0, y: 0.25, z: 0 }, rotation: qPeak }],
      [{ position: { x: 0, y: 0.05, z: 0 }, rotation: q0 }],
      [{ position: { x: 0, y: 0, z: 0 }, rotation: q0 }],
    ];

    const stripped = stripGltfTrackByShellError({
      times,
      poses,
      shellRadii: [0.2],
      toleranceMetres: 1e-3,
      pinnedIndices: [1],
    });
    assert.ok(stripped.keptIndices.includes(0));
    assert.ok(stripped.keptIndices.includes(1));
    assert.ok(stripped.keptIndices.includes(2));
    assert.ok(stripped.keptIndices.includes(4));
    assert.ok(stripped.maxErrorMetres <= 1e-3);
  });
});
