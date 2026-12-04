import { AutoMovieEngineNativeCoordinate } from "@automovie/engine";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieNativeCoordinate,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("AutoMovieEngineNativeCoordinate", () => {
  test("locates closed-form ellipse coordinates in both halves across authored scales", (): void => {
    function refused(label: string, job: () => unknown): void {
      let error: unknown = null;
      try {
        job();
      } catch (caught: unknown) {
        error = caught;
      }
      assert(error instanceof Error, label);
    }
    const components: (0 | 1)[] = [0, 1];
    const halves: (1 | -1)[] = [1, -1];

    for (const scale of [0.001, 1, 1000]) {
      const a: number = 3 * scale;
      const b: number = 2 * scale;
      const values: IAutoMovieLoftViewRead.IValues = {
        extents: [a, b, a, b],
        shoulders: [
          Math.SQRT2 - 1,
          Math.SQRT2 - 1,
          Math.SQRT2 - 1,
          Math.SQRT2 - 1,
        ],
      };
      const limit: number = 1e-10 * Math.max(1, scale);

      for (const component of components)
        for (const half of halves)
          for (const share of [-1, -0.93, -0.5, 0, 0.31, 0.87, 1]) {
            const label: string = `${scale}/${component}/${half}/${share}`;
            const target: number = share * (component === 0 ? a : b);
            const result: IAutoMovieNativeCoordinate.IResult =
              AutoMovieEngineNativeCoordinate.locate(
                values,
                component,
                half,
                target,
              );
            const other: number =
              half * (component === 0 ? b : a) * Math.sqrt(1 - share * share);
            const expected: number[] =
              component === 0 ? [target, other] : [other, target];
            const radius: number = Math.hypot(...result.point);
            assert(
              result.point.every((v: number, i: number): boolean =>
                nclose(v, expected[i]!, limit),
              ),
              `${label} point`,
            );
            assert(
              nclose(result.point[component] - target, result.residual, limit),
              `${label} residual`,
            );
            assert(
              Math.hypot(
                result.point[0] - radius * Math.cos(result.phase),
                result.point[1] - radius * Math.sin(result.phase),
              ) <= limit,
              `${label} phase`,
            );
            assert(
              share === -1 || share === 1
                ? result.iterations === 0
                : result.iterations >= 0 && result.iterations <= 64,
              `${label} iterations`,
            );
          }

      for (const target of [b * (1 + 1e-6), -b * (1 + 1e-6)])
        refused(`${scale} target ${target}`, (): unknown =>
          AutoMovieEngineNativeCoordinate.locate(values, 1, 1, target),
        );
    }
  });

  test("refuses collapsed extents and preserves an authored coordinate getter error", (): void => {
    function refused(label: string, job: () => unknown): void {
      let error: unknown = null;
      try {
        job();
      } catch (caught: unknown) {
        error = caught;
      }
      assert(error instanceof Error, label);
    }

    const values: IAutoMovieLoftViewRead.IValues = {
      extents: [1, 1, 1, 1],
      shoulders: [0.4, 0.4, 0.4, 0.4],
    };
    refused("collapsed", (): unknown =>
      AutoMovieEngineNativeCoordinate.locate(
        { ...values, extents: [0, 0, 0, 0] },
        1,
        1,
        0,
      ),
    );

    const marker: Error = new Error("original coordinate datum");
    const extents: number[] = [1, 1, 1, 1];
    Object.defineProperty(extents, 1, {
      get: (): never => {
        throw marker;
      },
    });
    let caught: unknown = null;
    try {
      AutoMovieEngineNativeCoordinate.locate({ ...values, extents }, 1, 1, 0);
    } catch (error: unknown) {
      caught = error;
    }
    assert(caught === marker, "getter exception kept");
  });
});
