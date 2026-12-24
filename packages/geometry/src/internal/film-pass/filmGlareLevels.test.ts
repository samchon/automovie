import type { IAutoMovieFilmOptics } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import { filmGlareLevels } from "./filmGlareLevels";

test("goes one level deeper at each doubling of a deviation from four pixels on", (): void => {
  const kernels: IAutoMovieFilmOptics.IGlareKernel[] = [1, 3, 4, 7, 8, 16].map(
    (pixels: number): IAutoMovieFilmOptics.IGlareKernel => ({ deviation: pixels / 1024, weight: 1 }),
  );
  assert.deepEqual(filmGlareLevels(1024, kernels), [0, 0, 1, 1, 2, 3]);
});
