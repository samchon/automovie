import type {
  IAutoMoviePatternFinding,
  IAutoMoviePatternPlacement,
  IAutoMovieSurfacePattern,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { judgePair } from "./judgePair";

const PATTERN = {
  adjacency: 0.05, joint: 0.01, jointTolerance: 0.002, grainToleranceDeg: 5,
} as IAutoMovieSurfacePattern;

function piece(id: string, u: number, grainDeg: number = 0): IAutoMoviePatternPlacement {
  return {
    id, grainDeg,
    outline: [{ u, v: 0 }, { u: u + 1, v: 0 }, { u: u + 1, v: 1 }, { u, v: 1 }],
  } as IAutoMoviePatternPlacement;
}

function judged(pattern: IAutoMovieSurfacePattern, left: IAutoMoviePatternPlacement, right: IAutoMoviePatternPlacement): IAutoMoviePatternFinding[] {
  const findings: IAutoMoviePatternFinding[] = [];
  judgePair(pattern, left, right, findings);
  return findings;
}

void test("passes a joint within tolerance and matching grain", (): void => {
  assert.deepEqual(judged(PATTERN, piece("a", 0), piece("b", 1.011)), []);
});

void test("reports an overlap and nothing else for interpenetrating pieces", (): void => {
  const findings = judged(PATTERN, piece("a", 0), piece("b", 0.9, 30));
  assert.deepEqual(findings.map((f) => f.kind), ["module-overlap"]);
  assert.ok(Math.abs(findings[0]!.measured + 0.1) < 1e-12);
  assert.deepEqual(findings[0]!.occurrences, ["a", "b"]);
});

void test("reports joint deviation and grain break within the adjacency gap", (): void => {
  const findings = judged(PATTERN, piece("a", 0), piece("b", 1.03, 20));
  assert.deepEqual(findings.map((f) => f.kind), ["joint-deviation", "grain-break"]);
  assert.equal(findings[0]!.limit, 0.01);
  assert.equal(findings[1]!.measured, 20);
});

void test("ignores pieces beyond the adjacency gap and grain when its tolerance is null", (): void => {
  assert.deepEqual(judged(PATTERN, piece("a", 0), piece("b", 1.2, 45)), []);
  assert.deepEqual(judged({ ...PATTERN, grainToleranceDeg: null }, piece("a", 0), piece("b", 1.01, 45)), []);
});
