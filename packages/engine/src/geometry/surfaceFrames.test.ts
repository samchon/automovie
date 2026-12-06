import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMoviePreparedSurfaceFrame,
  IAutoMovieSurfaceFrame,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("surface frames", () => {
  test("normalizes directed tangent frames across finite scales and rejects degenerate bases", (): void => {
    const origin: IAutoMovieVector3 = { x: 3, y: -2, z: 5 };
    const forward: IAutoMovieVector3 = { x: 4, y: 6, z: 8 };
    const normal: IAutoMovieVector3 = { x: 0, y: 3, z: 4 };
    const request: IAutoMovieSurfaceFrame = { origin, forward, normal };
    function basis(
      frame: IAutoMovieSweepFrame,
      x: IAutoMovieVector3,
      y: IAutoMovieVector3,
      n: IAutoMovieVector3,
    ): boolean {
      return vclose(frame.x, x) && vclose(frame.y, y) && vclose(frame.normal, n);
    }
    const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const Y: IAutoMovieVector3 = { x: 0, y: 0.8, z: -0.6 };
    const N: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.8 };

    const result: IAutoMovieSweepFrame =
      AutoMovieEngineGeometry.normalizeSurfaceFrame(request);
    assert(vclose(result.origin, origin) && basis(result, X, Y, N), "basis");
    for (const k of [1e-300, 1, 1e300])
      assert(
        basis(
          AutoMovieEngineGeometry.normalizeSurfaceFrame({
            origin,
            forward: { x: 4 * k, y: 6 * k, z: 8 * k },
            normal: { x: 0, y: 3 * k, z: 4 * k },
          }),
          X,
          Y,
          N,
        ),
        `scaled ${k}`,
      );

    assert(
      basis(
        AutoMovieEngineGeometry.normalizeSurfaceFrame({
          ...request,
          normal: { x: 0, y: -3, z: -4 },
        }),
        X,
        { x: 0, y: -0.8, z: 0.6 },
        { x: 0, y: -0.6, z: -0.8 },
      ),
      "reversed normal",
    );

    for (const x of [1e-300, 1e-320])
      assert(
        basis(
          AutoMovieEngineGeometry.normalizeSurfaceFrame({
            origin,
            forward: { x, y: 0, z: 1 },
            normal: { x: 0, y: 0, z: 1 },
          }),
          X,
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ),
        `near parallel ${x}`,
      );

    for (const frame of [
      { ...request, forward: { x: 0, y: 0, z: 0 } },
      { ...request, normal: { x: 0, y: 0, z: 0 } },
      { ...request, forward: { x: 0, y: 3, z: 4 } },
      { ...request, forward: { x: 0, y: -6, z: -8 } },
    ])
      assert(
        throwsError(
          (): IAutoMovieSweepFrame =>
            AutoMovieEngineGeometry.normalizeSurfaceFrame(frame),
        ),
        "refused",
      );

    result.origin.x = 999;
    result.x.y = 999;
    result.y.z = 999;
    result.normal.x = 999;
    assert(
      vclose(origin, { x: 3, y: -2, z: 5 }) &&
        vclose(forward, { x: 4, y: 6, z: 8 }) &&
        vclose(normal, { x: 0, y: 3, z: 4 }),
      "no alias",
    );
    const retained: IAutoMovieSweepFrame =
      AutoMovieEngineGeometry.normalizeSurfaceFrame(request);
    origin.y = 7;
    forward.x = -4;
    const changed: IAutoMovieSweepFrame =
      AutoMovieEngineGeometry.normalizeSurfaceFrame(request);
    assert(
      vclose(retained.origin, { x: 3, y: -2, z: 5 }) &&
        vclose(retained.x, X) &&
        vclose(changed.origin, { x: 3, y: 7, z: 5 }) &&
        vclose(changed.x, { x: -1, y: 0, z: 0 }) &&
        vclose(changed.y, { x: 0, y: -0.8, z: 0.6 }),
      "reads current records",
    );
  });

  test("places prepared points in a target frame without losing the original source coordinates", (): void => {
    const level = {
      origin: { x: 0, y: 0, z: 0 },
      forward: { x: 1, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    };

    const source: IAutoMovieVector3[] = [
      { x: -1, y: 0, z: -1 },
      { x: 2, y: 0, z: -1 },
      { x: -1, y: 0, z: 2 },
    ];
    for (const sign of [-1, 1]) {
      const prepared: IAutoMoviePreparedSurfaceFrame =
        AutoMovieEngineGeometry.prepareSurfaceFrame(source, {
          x: 0,
          y: sign,
          z: 0,
        });
      assert(
        vclose(prepared.frame.normal, { x: 0, y: sign, z: 0 }),
        `normal ${sign}`,
      );
      const placed: IAutoMovieVector3[] =
        AutoMovieEngineGeometry.placeSurfaceFrame(prepared, level);
      source.forEach((p: IAutoMovieVector3, i: number): void =>
        assert(vclose(placed[i]!, { ...p, z: sign * p.z }), `point ${sign}/${i}`),
      );
    }

    const flat: IAutoMovieVector3[] = AutoMovieEngineGeometry.placeSurfaceFrame(
      AutoMovieEngineGeometry.prepareSurfaceFrame([
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 3, z: 0 },
        { x: 0, y: 0, z: 3 },
      ]),
      level,
    );
    [
      { x: -1, y: 0, z: 1 },
      { x: 2, y: 0, z: 1 },
      { x: -1, y: 0, z: -2 },
    ].forEach((p: IAutoMovieVector3, i: number): void =>
      assert(vclose(flat[i]!, p), `YZ point ${i}`),
    );

    const s: number = 1e-180;
    const tiny: IAutoMovieVector3[] = AutoMovieEngineGeometry.placeSurfaceFrame(
      AutoMovieEngineGeometry.prepareSurfaceFrame([
        { x: 0, y: 0, z: 0 },
        { x: s, y: 0, z: 0 },
        { x: 0, y: s, z: 0 },
      ]),
      {
        origin: { x: 0, y: 0, z: 0 },
        forward: { x: 1e288, y: 0, z: 1e300 },
        normal: { x: 0, y: 0, z: 1e300 },
      },
    );
    assert(
      nclose(tiny[0]!.x / s, -1 / 3) &&
        nclose(tiny[0]!.y / s, -1 / 3) &&
        nclose(tiny[1]!.x / s, 2 / 3) &&
        nclose(tiny[2]!.y / s, 2 / 3) &&
        nclose(tiny[2]!.z / s, 0),
      "tiny triangle",
    );

    const prepared: IAutoMoviePreparedSurfaceFrame =
      AutoMovieEngineGeometry.prepareSurfaceFrame(source, {
        x: 0,
        y: 1,
        z: 0,
      });
    const target = {
      origin: { x: 10, y: 20, z: 30 },
      forward: { x: 0, y: 5, z: 9 },
      normal: { x: 0, y: 0, z: 3 },
    };
    const expected: IAutoMovieVector3[] = [
      { x: 9, y: 19, z: 30 },
      { x: 9, y: 22, z: 30 },
      { x: 12, y: 19, z: 30 },
    ];
    const placed: IAutoMovieVector3[] = AutoMovieEngineGeometry.placeSurfaceFrame(
      prepared,
      target,
    );
    expected.forEach((p: IAutoMovieVector3, i: number): void =>
      assert(vclose(placed[i]!, p), `placed ${i}`),
    );
    function length(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    assert(
      nclose(length(placed[0]!, placed[1]!), 3) &&
        nclose(length(placed[0]!, placed[2]!), 3) &&
        nclose(length(placed[1]!, placed[2]!), Math.sqrt(18)),
      "edges unscaled",
    );
    assert(
      vclose(
        {
          x: (placed[0]!.x + placed[1]!.x + placed[2]!.x) / 3,
          y: (placed[0]!.y + placed[1]!.y + placed[2]!.y) / 3,
          z: (placed[0]!.z + placed[1]!.z + placed[2]!.z) / 3,
        },
        target.origin,
      ),
      "centroid",
    );

    const restored: IAutoMovieVector3[] =
      AutoMovieEngineGeometry.placeSurfaceFrame(prepared, prepared.frame);
    source.forEach((p: IAutoMovieVector3, i: number): void =>
      assert(vclose(restored[i]!, p), `round trip ${i}`),
    );

    source[0]!.x = 999;
    placed[0]!.x = -999;
    const repeated: IAutoMovieVector3[] =
      AutoMovieEngineGeometry.placeSurfaceFrame(prepared, target);
    expected.forEach((p: IAutoMovieVector3, i: number): void =>
      assert(vclose(repeated[i]!, p), `repeat ${i}`),
    );

    const plane: IAutoMovieVector3[] = [
      { x: -1, y: -1, z: 0 },
      { x: 2, y: -1, z: 0 },
      { x: -1, y: 2, z: 0 },
    ];
    const M: number = Number.MAX_VALUE;
    for (const points of [
      ...[0, 1, 2, 4].map((n: number): IAutoMovieVector3[] =>
        Array.from(
          { length: n },
          (_: unknown, i: number): IAutoMovieVector3 => plane[i % 3]!,
        ),
      ),
      [plane[0]!, plane[0]!, plane[2]!],
      [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 1, z: 1 },
        { x: 2, y: 2, z: 2 },
      ],
      [
        { x: -M, y: 0, z: 0 },
        { x: M, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
      ],
    ])
      assert(
        throwsError((): unknown =>
          AutoMovieEngineGeometry.prepareSurfaceFrame(points),
        ),
        `prepare refuses ${points.length} points`,
      );
    for (const reference of [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ])
      assert(
        throwsError((): unknown =>
          AutoMovieEngineGeometry.prepareSurfaceFrame(plane, reference),
        ),
        "reference refused",
      );
    const ready: IAutoMoviePreparedSurfaceFrame =
      AutoMovieEngineGeometry.prepareSurfaceFrame(plane);
    const up = {
      origin: { x: 0, y: 0, z: 0 },
      forward: { x: 1, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    };
    for (const frame of [
      { ...up, forward: { x: 0, y: 0, z: 0 } },
      { ...up, normal: { x: 0, y: 0, z: 0 } },
      { ...up, forward: { x: 0, y: 0, z: -2 } },
    ])
      assert(
        throwsError((): unknown =>
          AutoMovieEngineGeometry.placeSurfaceFrame(ready, frame),
        ),
        "frame refused",
      );
    const huge: IAutoMoviePreparedSurfaceFrame =
      AutoMovieEngineGeometry.prepareSurfaceFrame([
        { x: -M / 2, y: 0, z: 0 },
        { x: M / 2, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
      ]);
    assert(
      throwsError((): unknown =>
        AutoMovieEngineGeometry.placeSurfaceFrame(huge, {
          ...up,
          origin: { x: M, y: 0, z: 0 },
        }),
      ),
      "overflowing destination refused",
    );
    const recovered: IAutoMovieVector3[] =
      AutoMovieEngineGeometry.placeSurfaceFrame(ready, up);
    plane.forEach((p: IAutoMovieVector3, i: number): void =>
      assert(vclose(recovered[i]!, p), `recovered ${i}`),
    );
  });
});
