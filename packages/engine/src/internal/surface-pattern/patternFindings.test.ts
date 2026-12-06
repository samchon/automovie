import type { IAutoMoviePatternPlacement, IAutoMovieSurfacePattern } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { patternFindings } from "./patternFindings";

const PATTERN = {
  adjacency: 0.05, joint: 0.01, jointTolerance: 0.002, grainToleranceDeg: null, minimumPiece: 0.25,
} as IAutoMovieSurfacePattern;

function piece(id: string, u: number, v: number, coverage: number = 1, punchedArea: number = 0): IAutoMoviePatternPlacement {
  return {
    id, coverage, punchedArea, grainDeg: 0,
    center: { u: u + 0.5, v: v + 0.5 }, size: { u: 1, v: 1 },
    outline: [{ u, v }, { u: u + 1, v }, { u: u + 1, v: v + 1 }, { u, v: v + 1 }],
  } as IAutoMoviePatternPlacement;
}

void test("lists per-piece findings before pair findings", (): void => {
  const findings = patternFindings(PATTERN, [
    piece("a", 0, 0), piece("b", 1.03, 0, 0.2), piece("c", 0, 1.01, 1, 0.1),
  ]);
  assert.deepEqual(
    findings.map((f) => [f.kind, ...f.occurrences]),
    [
      ["sliver", "b"],
      ["unsupported-piece", "c"],
      ["joint-deviation", "a", "b"],
      // The diagonal pair is within the adjacency on its u normal, as the
      // projection-gap narrow phase documents.
      ["joint-deviation", "b", "c"],
    ],
  );
});

void test("finds nothing for an empty run or a correctly jointed row", (): void => {
  assert.deepEqual(patternFindings(PATTERN, []), []);
  assert.deepEqual(patternFindings(PATTERN, [piece("a", 0, 0), piece("b", 1.01, 0), piece("c", 2.02, 0)]), []);
});
