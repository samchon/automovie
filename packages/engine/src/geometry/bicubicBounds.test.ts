import { AutoMovieEngineCurve } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteStream64,
} from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("bicubic bounds encloses finite Hermite height intervals and diagnoses an exhausted certificate", (): void => {
  function atlas(x: number): IAutoMovieBicubicAtlasTessellation64.IInput {
    return {
      topologyDomain: "finite-bound-atlas",
      controlsMm: Array.from(
        { length: 16 },
        (_, index): AutoMovieVector3Tuple => [
          x,
          Math.floor(index / 4),
          index % 4,
        ],
      ),
      patches: [
        {
          id: "plane",
          controlIds: Array.from({ length: 16 }, (_, index) => index),
        },
      ],
      toleranceMm: 0.01,
      maxCells: 1,
      maxVerticesPerChunk: 4,
    };
  }
  function hermite(x: number): IAutoMovieLocalHermiteStream64.IInput {
    function path(y: number): IAutoMovieCubicBezierCurve64 {
      return {
        type: "cubicBezier",
        name: `path-${y}`,
        closed: false,
        unit: "mm",
        phaseUnit: "normalized",
        phaseIntervals: [1],
        spans: [
          [
            [x, y, 0],
            [x, y, 1],
            [x, y, 2],
            [x, y, 3],
          ],
        ],
      };
    }
    return {
      name: "finite-bound-hermite",
      topologyDomain: "finite-bound-hermite",
      stations: [0, 3],
      paths: [path(0), path(3)],
      toleranceMm: 0.01,
      maxCellsPerInterval: 1,
      maxVerticesPerChunk: 4,
      stationInterpolation: "ruled",
    };
  }
  function summarizeAtlas(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
  ): IAutoMovieBicubicAtlasTessellation64.ISummary {
    const stream = AutoMovieEngineCurve.tessellateBicubicAtlas64(input);
    let next = stream.next();
    while (!next.done) next = stream.next();
    return next.value;
  }

  assert.deepStrictEqual(
    summarizeAtlas(atlas(0)).diagnostics,
    [],
    "affine atlas diagnostics",
  );
  assert.deepStrictEqual(
    AutoMovieEngineCurve.planLocalHermite64(hermite(0)).plan(0).leaves.length,
    1,
    "affine Hermite leaf count",
  );

  const extreme: number = 2 ** 1023;
  const diagnostic: string = "overflowed tensor derivative estimate";
  const misses: string[] = [];
  if (
    !summarizeAtlas(atlas(extreme)).diagnostics.some((message) =>
      message.includes(diagnostic),
    )
  )
    misses.push("atlas derivative overflow");
  const interval = AutoMovieEngineCurve.planLocalHermite64(
    hermite(extreme),
  ).plan(0);
  if (
    interval.reason !== `arithmetic-unprocessed: ${diagnostic}` ||
    interval.leaves.length
  )
    misses.push(`Hermite derivative overflow: ${interval.reason}`);

  const invalidPolicies = [
    [{ toleranceMm: 0 }, { toleranceMm: 0 }],
    [{ maxCells: 0 }, { maxCellsPerInterval: 0 }],
    [{ maxVerticesPerChunk: 2 }, { maxVerticesPerChunk: 2 }],
    [{ vertexOffset: -1 }, { vertexOffset: -1 }],
  ] as const;
  for (const [
    index,
    [atlasPolicy, hermitePolicy],
  ] of invalidPolicies.entries()) {
    if (
      !throwsError(
        () => summarizeAtlas({ ...atlas(0), ...atlasPolicy }),
        "positive tolerance and atlas budgets",
      )
    )
      misses.push(`atlas policy ${index}`);
    if (
      !throwsError(
        () =>
          AutoMovieEngineCurve.planLocalHermite64({
            ...hermite(0),
            ...hermitePolicy,
          }),
        "positive tolerance and resource budgets",
      )
    )
      misses.push(`Hermite policy ${index}`);
  }
  assert.deepStrictEqual(misses, [], "admission and arithmetic receipts");
});
