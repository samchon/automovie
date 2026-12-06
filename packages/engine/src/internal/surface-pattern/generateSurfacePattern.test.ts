import type {
  IAutoMoviePatternCandidate,
  IAutoMoviePatternPoint,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { generateSurfacePattern } from "./generateSurfacePattern";
import { patternFindings } from "./patternFindings";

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

function zone(id: string, region: IAutoMoviePatternPoint[]): IAutoMovieSurfacePatternZone {
  return {
    id,
    region,
    origin: { u: 0, v: 0 },
    period: { u: 0.5, v: 0.5 },
    reach: { u: 0.5, v: 0.5 },
    material: null,
    generate: ({ column, row, origin }): IAutoMoviePatternCandidate[] => [
      {
        id: `t-${column}-${row}`,
        center: { u: origin.u + 0.25, v: origin.v + 0.25 },
        size: { u: 0.5, v: 0.5 },
        rotationDeg: 0,
        grainDeg: 0,
        mirror: false,
      },
    ],
  };
}

function pattern(change: Partial<IAutoMovieSurfacePattern>): IAutoMovieSurfacePattern {
  return {
    id: "floor",
    zones: [zone("hall", rectangle(0, 0, 2, 1))],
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

void test("lays each zone in order and totals its quantities", (): void => {
  const declared: IAutoMovieSurfacePattern = pattern({
    zones: [
      zone("hall", rectangle(0, 0, 2, 1)),
      zone("porch", rectangle(2, 0, 2.75, 0.5)),
    ],
  });
  const result = generateSurfacePattern({ pattern: declared });
  assert.equal(result.id, "floor");
  assert.deepEqual(
    result.placements.map((placement): string => placement.id),
    [
      "hall/t-0-0",
      "hall/t-1-0",
      "hall/t-2-0",
      "hall/t-3-0",
      "hall/t-0-1",
      "hall/t-1-1",
      "hall/t-2-1",
      "hall/t-3-1",
      "porch/t-4-0",
      "porch/t-5-0",
    ],
  );
  assert.deepEqual(
    result.quantities.zones.map((quantity): string => quantity.zone),
    ["hall", "porch"],
  );
  assert.equal(result.quantities.modules, 10);
  assert.equal(result.quantities.whole, 9);
  assert.equal(result.quantities.cut, 1);
  assert.equal(result.quantities.netRegionArea, 2.375);
  assert.equal(result.quantities.coveredArea, 2.375);
  assert.deepEqual(result.findings, patternFindings(declared, result.placements));
});

void test("nets the exclusions out of each zone's region area", (): void => {
  const result = generateSurfacePattern({
    pattern: pattern({
      exclusions: [{ id: "drain", polygon: rectangle(0.25, 0.25, 0.75, 0.75) }],
    }),
  });
  assert.ok(Math.abs(result.quantities.zones[0]!.netRegionArea - 1.75) < 1e-12);
});

void test("refuses overlapping zones and a region that is not convex", (): void => {
  assert.throws(
    () =>
      generateSurfacePattern({
        pattern: pattern({
          zones: [
            zone("hall", rectangle(0, 0, 2, 1)),
            zone("porch", rectangle(1.5, 0, 2.5, 1)),
          ],
        }),
      }),
    /pattern zones "hall" and "porch" overlap/,
  );
  assert.throws(
    () =>
      generateSurfacePattern({
        pattern: pattern({
          zones: [
            zone("hall", [
              { u: 0, v: 0 },
              { u: 1, v: 0 },
              { u: 2, v: 0 },
            ]),
          ],
        }),
      }),
    /pattern zone\[0\] region needs at least three non-collinear points/,
  );
});
