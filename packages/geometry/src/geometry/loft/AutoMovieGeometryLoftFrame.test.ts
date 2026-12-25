import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidQuaternion } from "../solid/AutoMovieGeometrySolidQuaternion";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryLoftFrame } from "./AutoMovieGeometryLoftFrame";
import type { IAutoMovieLoftSectionFrame } from "./IAutoMovieLoftSectionFrame";

function frameFromAxisAngle(
  origin: [number, number, number],
  axis: [number, number, number],
  degrees: number,
): IAutoMovieLoftSectionFrame {
  const q = AutoMovieGeometrySolidQuaternion.fromAxisAngle(axis, degrees);
  return {
    origin,
    u: AutoMovieGeometrySolidQuaternion.rotate(q, [1, 0, 0]),
    v: AutoMovieGeometrySolidQuaternion.rotate(q, [0, 0, 1]),
  };
}

describe("AutoMovieGeometryLoftFrame", (): void => {
  test("horizontal, normal, place and local agree across scales and oriented frames", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const h: IAutoMovieLoftSectionFrame =
        AutoMovieGeometryLoftFrame.horizontal(2.5 * scale);
      assert.deepEqual(h, {
        origin: [0, 2.5 * scale, 0],
        u: [1, 0, 0],
        v: [0, 0, 1],
      });
      assert.deepEqual(AutoMovieGeometryLoftFrame.normal(h), [0, 1, 0]);

      const frames: readonly IAutoMovieLoftSectionFrame[] = [
        h,
        frameFromAxisAngle([scale, -2 * scale, 3 * scale], [1, 0, 0], 90),
        frameFromAxisAngle([-4 * scale, 0.5 * scale, 2 * scale], [1, -2, 2], 65),
      ];
      for (const frame of frames) {
        const n: [number, number, number] =
          AutoMovieGeometryLoftFrame.normal(frame);
        assert.ok(
          Math.abs(AutoMovieGeometrySolidVector.distance(n, [0, 0, 0]) - 1) <=
            1e-12,
        );
        assert.ok(
          Math.abs(AutoMovieGeometrySolidVector.dot(n, frame.u)) <= 1e-12,
        );
        assert.ok(
          Math.abs(AutoMovieGeometrySolidVector.dot(n, frame.v)) <= 1e-12,
        );

        const x: number = 1.7 * scale;
        const z: number = -0.8 * scale;
        const placed: [number, number, number] =
          AutoMovieGeometryLoftFrame.place(frame, x, z);
        const projected: [number, number] = AutoMovieGeometryLoftFrame.local(
          frame,
          [
            placed[0] + 3 * scale * n[0],
            placed[1] + 3 * scale * n[1],
            placed[2] + 3 * scale * n[2],
          ],
        );
        assert.ok(Math.abs(projected[0] - x) <= 1e-11 * scale);
        assert.ok(Math.abs(projected[1] - z) <= 1e-11 * scale);
      }
    }
  });

  test("rate measures constant world angular velocity across unrelated turn axes and spans", (): void => {
    const axes: readonly [number, number, number][] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [2, -3, 6],
    ];
    for (const axis of axes) {
      const unitAxis: [number, number, number] =
        AutoMovieGeometrySolidVector.unit(axis)!;
      const a: IAutoMovieLoftSectionFrame = frameFromAxisAngle(
        [0, 0, 0],
        [0, 1, 0],
        25,
      );
      const qA = AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 1, 0], 25);
      const qDelta = AutoMovieGeometrySolidQuaternion.fromAxisAngle(axis, 60);
      const qB = AutoMovieGeometrySolidQuaternion.multiply(qDelta, qA);
      const b: IAutoMovieLoftSectionFrame = {
        origin: [0, 10, 0],
        u: AutoMovieGeometrySolidQuaternion.rotate(qB, [1, 0, 0]),
        v: AutoMovieGeometrySolidQuaternion.rotate(qB, [0, 0, 1]),
      };
      const span: number = 4;
      const w: [number, number, number] = AutoMovieGeometryLoftFrame.rate(
        a,
        b,
        span,
      );
      const expectedAngle: number = (Math.PI / 3) / span;
      assert.ok(
        AutoMovieGeometrySolidVector.distance(w, [
          unitAxis[0] * expectedAngle,
          unitAxis[1] * expectedAngle,
          unitAxis[2] * expectedAngle,
        ]) <= 1e-12,
      );
    }

    const same: IAutoMovieLoftSectionFrame =
      AutoMovieGeometryLoftFrame.horizontal(10);
    assert.ok(
      AutoMovieGeometrySolidVector.distance(
        AutoMovieGeometryLoftFrame.rate(same, same, 2),
        [0, 0, 0],
      ) <= 1e-15,
    );
  });

  test("interpolate preserves endpoints, orthonormal axes, slerp default and Hermite turning", (): void => {
    const a: IAutoMovieLoftSectionFrame =
      AutoMovieGeometryLoftFrame.horizontal(0);
    const b: IAutoMovieLoftSectionFrame =
      AutoMovieGeometryLoftFrame.horizontal(20);
    const flatMid: IAutoMovieLoftSectionFrame =
      AutoMovieGeometryLoftFrame.interpolate(
        a,
        b,
        [0, 20, 0],
        [0, 20, 0],
        0.5,
      );
    assert.deepEqual(flatMid.origin, [0, 10, 0]);
    assert.deepEqual(flatMid.u, a.u);
    assert.deepEqual(flatMid.v, a.v);

    const tilted: IAutoMovieLoftSectionFrame = frameFromAxisAngle(
      [5, 15, -3],
      [1, -2, 2],
      80,
    );
    const wConst: [number, number, number] = AutoMovieGeometryLoftFrame.rate(
      a,
      tilted,
      1,
    );
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const slerpFrame: IAutoMovieLoftSectionFrame =
        AutoMovieGeometryLoftFrame.interpolate(
          a,
          tilted,
          [5, 15, -3],
          [5, 15, -3],
          t,
        );
      const hermiteConst: IAutoMovieLoftSectionFrame =
        AutoMovieGeometryLoftFrame.interpolate(
          a,
          tilted,
          [5, 15, -3],
          [5, 15, -3],
          t,
          wConst,
          wConst,
        );
      assert.ok(
        Math.abs(
          AutoMovieGeometrySolidVector.distance(slerpFrame.u, [0, 0, 0]) - 1,
        ) <= 1e-12,
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometrySolidVector.distance(slerpFrame.v, [0, 0, 0]) - 1,
        ) <= 1e-12,
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometrySolidVector.dot(slerpFrame.u, slerpFrame.v),
        ) <= 1e-12,
      );
      assert.ok(
        AutoMovieGeometrySolidVector.distance(slerpFrame.u, hermiteConst.u) <=
          1e-12,
      );
      assert.ok(
        AutoMovieGeometrySolidVector.distance(slerpFrame.v, hermiteConst.v) <=
          1e-12,
      );
      if (t === 0) {
        assert.ok(
          AutoMovieGeometrySolidVector.distance(slerpFrame.origin, a.origin) <=
            1e-12,
        );
        assert.ok(
          AutoMovieGeometrySolidVector.distance(slerpFrame.u, a.u) <= 1e-12,
        );
      }
      if (t === 1) {
        assert.ok(
          AutoMovieGeometrySolidVector.distance(
            slerpFrame.origin,
            tilted.origin,
          ) <= 1e-12,
        );
        assert.ok(
          AutoMovieGeometrySolidVector.distance(slerpFrame.u, tilted.u) <=
            1e-12,
        );
      }
    }

    const curved: IAutoMovieLoftSectionFrame =
      AutoMovieGeometryLoftFrame.interpolate(
        a,
        tilted,
        [2, 10, 0],
        [8, 20, -6],
        0.5,
        [0.4, 0, 0],
        [0, 0, -0.5],
      );
    assert.ok(
      Math.abs(
        AutoMovieGeometrySolidVector.distance(curved.u, [0, 0, 0]) - 1,
      ) <= 1e-12,
    );
    assert.ok(
      Math.abs(AutoMovieGeometrySolidVector.dot(curved.u, curved.v)) <= 1e-12,
    );
  });
});
