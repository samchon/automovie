import type {
  IAutoMoviePatternPoint,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { validatePattern } from "./validatePattern";

function rectangle(
  minU: number,
  minV: number,
  maxU: number,
  maxV: number,
): IAutoMoviePatternPoint[] {
  return [
    { u: minU, v: minV },
    { u: maxU, v: minV },
    { u: maxU, v: maxV },
    { u: minU, v: maxV },
  ];
}

function zone(
  change: Partial<IAutoMovieSurfacePatternZone>,
): IAutoMovieSurfacePatternZone {
  return {
    id: "field",
    region: rectangle(0, 0, 2, 1),
    origin: { u: 0, v: 0 },
    period: { u: 0.5, v: 0.5 },
    reach: { u: 0.5, v: 0.5 },
    material: null,
    generate: (): [] => [],
    ...change,
  };
}

function pattern(
  change: Partial<IAutoMovieSurfacePattern>,
): IAutoMovieSurfacePattern {
  return {
    id: "floor",
    zones: [zone({})],
    exclusions: [],
    joint: 0,
    jointTolerance: 0,
    adjacency: 0,
    minimumPiece: 0.25,
    grainToleranceDeg: null,
    seed: 7,
    variants: 1,
    ...change,
  };
}

void test("returns each exclusion as a canonical polygon in declaration order", (): void => {
  const exclusions = validatePattern(
    pattern({
      exclusions: [
        { id: "drain", polygon: rectangle(0.25, 0.25, 0.75, 0.75) },
        { id: "column", polygon: rectangle(1, 0, 1.5, 0.5) },
      ],
    }),
  );
  assert.equal(exclusions.length, 2);
  for (const exclusion of exclusions) assert.equal(exclusion.length, 4);
  assert.deepEqual(
    exclusions.map((polygon): number =>
      Math.min(...polygon.map((point): number => point.u)),
    ),
    [0.25, 1],
  );
});

void test("refuses a pattern field outside its admitted range", (): void => {
  const cases: [Partial<IAutoMovieSurfacePattern>, RegExp][] = [
    [{ zones: [] }, /a surface pattern needs at least one zone/],
    [{ joint: -1 }, /pattern joint must be >= 0/],
    [{ jointTolerance: -1 }, /pattern joint tolerance must be >= 0/],
    [{ adjacency: -1 }, /pattern adjacency must be >= 0/],
    [{ minimumPiece: 0 }, /pattern minimum piece must be in \(0, 1\]/],
    [{ minimumPiece: 1.5 }, /pattern minimum piece must be in \(0, 1\]/],
    [{ grainToleranceDeg: -1 }, /pattern grain tolerance must be >= 0/],
    [{ seed: -1 }, /pattern seed must be >= 0/],
    [{ variants: 0 }, /pattern variants must be >= 1/],
  ];
  for (const [change, message] of cases)
    assert.throws(() => validatePattern(pattern(change)), message);
  assert.doesNotThrow(() =>
    validatePattern(pattern({ minimumPiece: 1, grainToleranceDeg: 0 })),
  );
});

void test("refuses a repeated zone id and a zone lattice that is not positive", (): void => {
  assert.throws(
    () => validatePattern(pattern({ zones: [zone({}), zone({})] })),
    /pattern zone id "field" must be unique/,
  );
  assert.throws(
    () => validatePattern(pattern({ zones: [zone({ period: { u: 0, v: 1 } })] })),
    /pattern zone "field" period u must be > 0/,
  );
  assert.throws(
    () => validatePattern(pattern({ zones: [zone({ reach: { u: 1, v: 0 } })] })),
    /pattern zone "field" reach v must be > 0/,
  );
});

void test("refuses a repeated exclusion id and overlapping exclusions", (): void => {
  assert.throws(
    () =>
      validatePattern(
        pattern({
          exclusions: [
            { id: "drain", polygon: rectangle(0, 0, 0.5, 0.5) },
            { id: "drain", polygon: rectangle(1, 0, 1.5, 0.5) },
          ],
        }),
      ),
    /pattern exclusion id "drain" must be unique/,
  );
  assert.throws(
    () =>
      validatePattern(
        pattern({
          exclusions: [
            { id: "drain", polygon: rectangle(0, 0, 0.5, 0.5) },
            { id: "column", polygon: rectangle(0.25, 0, 0.75, 0.5) },
          ],
        }),
      ),
    /pattern exclusions "drain" and "column" overlap/,
  );
  assert.doesNotThrow(() =>
    validatePattern(
      pattern({
        exclusions: [
          { id: "drain", polygon: rectangle(0, 0, 0.5, 0.5) },
          { id: "column", polygon: rectangle(0.5, 0, 1, 0.5) },
        ],
      }),
    ),
  );
});

void test("refuses an exclusion polygon that is not convex", (): void => {
  assert.throws(
    () =>
      validatePattern(
        pattern({
          exclusions: [
            {
              id: "drain",
              polygon: [
                { u: 0, v: 0 },
                { u: 1, v: 0 },
                { u: 2, v: 0 },
              ],
            },
          ],
        }),
      ),
    /pattern exclusion "drain" polygon needs at least three non-collinear points/,
  );
});
