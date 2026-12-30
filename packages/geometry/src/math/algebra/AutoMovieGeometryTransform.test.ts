import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64, sinBinary64 } from "../../internal/binary64/binary64Operations";
import { AutoMovieGeometryTransform } from "./AutoMovieGeometryTransform";

describe("AutoMovieGeometryTransform", (): void => {
  test("identity and of build fresh non-aliasing transform records with default unit scale", (): void => {
    const a: IAutoMovieTransform = AutoMovieGeometryTransform.identity();
    const b: IAutoMovieTransform = AutoMovieGeometryTransform.identity();
    assert.notEqual(a, b);
    assert.deepEqual(a, {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });

    const t: IAutoMovieVector3 = { x: 2, y: -3, z: 4 };
    const r: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const built: IAutoMovieTransform = AutoMovieGeometryTransform.of(t, r);
    assert.equal(built.translation, t);
    assert.equal(built.rotation, r);
    assert.deepEqual(built.scale, { x: 1, y: 1, z: 1 });

    const s: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
    assert.equal(AutoMovieGeometryTransform.of(t, r, s).scale, s);
  });

  test("facing reads its default normal once and keeps Duff's signed tangent", () => {
    const origin = { x: -3, y: 1, z: 2 };
    for (const sign of [-1, 1]) {
      let reads = 0;
      const frame = AutoMovieGeometryTransform.facing(origin, {
        get x(): number { ++reads; return 0; },
        get y(): number { ++reads; return 0; },
        get z(): number { ++reads; return sign * 1e308; },
      });
      assert.equal(reads, 3);
      assert.notEqual(frame.translation, origin);
      const normal = AutoMovieGeometryTransform.axis(frame, "y");
      const tangent = AutoMovieGeometryTransform.axis(frame, "x");
      assert.ok(Math.abs(normal.z - sign) <= 2 * Number.EPSILON);
      assert.ok(Math.abs(tangent.x - 1) <= 2 * Number.EPSILON);
    }
  });

  test("facing builds orthonormal frames across axes and scales and refuses zero or parallel directions", (): void => {
    for (const [at, out, along] of [
      [{ x: 1, y: 2, z: 3 }, { x: 0, y: 5, z: 0 }, { x: 2, y: 1, z: 0 }],
      [{ x: -10, y: 0, z: 4 }, { x: 0, y: 0, z: -3 }, { x: 0, y: 1, z: 0 }],
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, undefined],
    ] as const) {
      const frame: IAutoMovieTransform = AutoMovieGeometryTransform.facing(at, out, along);
      const ax: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(frame, "x");
      const ay: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(frame, "y");
      const az: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(frame, "z");
      // Unit length and mutual orthogonality.
      for (const u of [ax, ay, az]) {
        const len2: number = u.x * u.x + u.y * u.y + u.z * u.z;
        assert.ok(Math.abs(len2 - 1) < 1e-12);
      }
      assert.ok(Math.abs(ax.x * ay.x + ax.y * ay.y + ax.z * ay.z) < 1e-12);
      assert.ok(Math.abs(ay.x * az.x + ay.y * az.y + ay.z * az.z) < 1e-12);
      assert.ok(Math.abs(ax.x * az.x + ax.y * az.y + ax.z * az.z) < 1e-12);
      // Right-handed: (x × y) · z = +1.
      const handed: number =
        (ax.y * ay.z - ax.z * ay.y) * az.x +
        (ax.z * ay.x - ax.x * ay.z) * az.y +
        (ax.x * ay.y - ax.y * ay.x) * az.z;
      assert.ok(Math.abs(handed - 1) < 1e-12);
    }

    assert.throws(() => AutoMovieGeometryTransform.facing({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }));
    assert.throws(() =>
      AutoMovieGeometryTransform.facing({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: -2, z: 0 }),
    );
  });

  test("compose chains parent translation and rotation while preserving child scale", (): void => {
    const half: number = Math.PI / 4; // 90 deg about +Z
    const parent: IAutoMovieTransform = AutoMovieGeometryTransform.of(
      { x: 10, y: 20, z: 30 },
      { x: 0, y: 0, z: sinBinary64(half), w: cosBinary64(half) },
      { x: 5, y: 5, z: 5 },
    );
    const child: IAutoMovieTransform = AutoMovieGeometryTransform.of(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 2, y: 3, z: 4 },
    );
    const composed: IAutoMovieTransform = AutoMovieGeometryTransform.compose(parent, child);
    // (1, 0, 0) rotated +90 deg about Z is (0, 1, 0), translated by (10, 20, 30) -> (10, 21, 30).
    assert.ok(Math.abs(composed.translation.x - 10) < 1e-12);
    assert.ok(Math.abs(composed.translation.y - 21) < 1e-12);
    assert.ok(Math.abs(composed.translation.z - 30) < 1e-12);
    assert.deepEqual(composed.scale, { x: 2, y: 3, z: 4 });
  });
});
