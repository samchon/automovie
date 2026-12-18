import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePatternCandidate,
  IAutoMoviePatternPlacement,
  IAutoMoviePatternPoint,
  IAutoMovieSurfacePattern,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";


import { layZone } from "./layZone";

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

// Half-metre square tiles laid in stack bond, one per lattice cell.
const ZONE: IAutoMovieSurfacePatternZone = {
  id: "field",
  region: rectangle(0, 0, 2, 1),
  origin: { u: 0, v: 0 },
  period: { u: 0.5, v: 0.5 },
  reach: { u: 0.5, v: 0.5 },
  material: "tile-surface",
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

const PATTERN = {
  id: "floor",
  seed: 7,
  variants: 1,
} as IAutoMovieSurfacePattern;

function lay(
  zone: IAutoMovieSurfacePatternZone,
  exclusions: IAutoMoviePatternPoint[][],
  occurrenceIds: Set<string> = new Set(),
): IAutoMoviePatternPlacement[] {
  const placements: IAutoMoviePatternPlacement[] = [];
  layZone(PATTERN, zone, zone.region, exclusions, placements, occurrenceIds);
  return placements;
}

void test("lays every whole module row by row and skips cells outside the region", (): void => {
  const occurrenceIds: Set<string> = new Set();
  const placements = lay(ZONE, [], occurrenceIds);
  assert.deepEqual(
    placements.map((placement): string => placement.id),
    [
      "field/t-0-0",
      "field/t-1-0",
      "field/t-2-0",
      "field/t-3-0",
      "field/t-0-1",
      "field/t-1-1",
      "field/t-2-1",
      "field/t-3-1",
    ],
  );
  assert.equal(occurrenceIds.size, 8);
  const first = placements[0]!;
  assert.equal(first.zone, "field");
  assert.equal(first.module, "t-0-0");
  assert.equal(first.material, "tile-surface");
  assert.deepEqual(first.center, { u: 0.25, v: 0.25 });
  assert.equal(first.cut, "none");
  assert.equal(first.area, 0.25);
  assert.equal(first.coverage, 1);
  assert.equal(first.punchedArea, 0);
  assert.equal(first.variant, 0);
});

void test("marks a module the region boundary trims", (): void => {
  const placements = lay({ ...ZONE, region: rectangle(0, 0, 1.75, 1) }, []);
  const trimmed = placements.filter((placement): boolean => placement.cut !== "none");
  assert.deepEqual(
    trimmed.map((placement): string => placement.id),
    ["field/t-3-0", "field/t-3-1"],
  );
  for (const placement of trimmed) {
    assert.equal(placement.cut, "boundary");
    assert.ok(Math.abs(placement.area - 0.125) < 1e-12);
    assert.ok(Math.abs(placement.coverage - 0.5) < 1e-12);
  }
});

void test("punches exclusions out of whole and trimmed modules", (): void => {
  const placements = lay({ ...ZONE, region: rectangle(0, 0, 1.75, 1) }, [
    rectangle(0.25, 0.25, 0.75, 0.75),
    rectangle(1.5, 0, 2, 0.25),
  ]);
  const cuts: Map<string, string> = new Map(
    placements.map((placement): [string, string] => [placement.id, placement.cut]),
  );
  assert.equal(cuts.get("field/t-0-0"), "exclusion");
  assert.equal(cuts.get("field/t-1-1"), "exclusion");
  assert.equal(cuts.get("field/t-3-0"), "both");
  assert.equal(cuts.get("field/t-3-1"), "boundary");
  assert.equal(cuts.get("field/t-2-0"), "none");
  const punched = placements.find((placement): boolean => placement.id === "field/t-0-0")!;
  assert.ok(Math.abs(punched.punchedArea - 0.0625) < 1e-12);
  assert.ok(Math.abs(punched.area - 0.1875) < 1e-12);
  // The corner bite leaves an L of six corners.
  assert.deepEqual(
    punched.pieces.map(({ outer, holes }) => [
      outer.map(({ x, y }) => `${x},${y}`).sort(),
      holes,
    ]),
    [[["0,0", "0,0.5", "0.25,0.25", "0.25,0.5", "0.5,0", "0.5,0.25"], []]],
  );
  const whole = placements.find((placement): boolean => placement.id === "field/t-2-0")!;
  assert.deepEqual(
    whole.pieces.map(({ outer }) => outer.map(({ x, y }) => `${x},${y}`).sort()),
    [["1,0", "1,0.5", "1.5,0", "1.5,0.5"]],
  );
});

void test("parts a module an exclusion runs across and holes one around it", (): void => {
  const placements = lay(ZONE, [
    // A strip far longer than the module, then a drain inside another.
    rectangle(0.125, -50, 0.25, 50),
    rectangle(0.625, 0.125, 0.75, 0.25),
  ]);
  const parted = placements.find((placement): boolean => placement.id === "field/t-0-0")!;
  assert.deepEqual(
    parted.pieces
      .map(({ outer }) => outer.map(({ x, y }) => `${x},${y}`).sort().join(" "))
      .sort(),
    ["0,0 0,0.5 0.125,0 0.125,0.5", "0.25,0 0.25,0.5 0.5,0 0.5,0.5"],
  );
  const drained = placements.find((placement): boolean => placement.id === "field/t-1-0")!;
  assert.equal(drained.pieces.length, 1);
  assert.deepEqual(
    drained.pieces[0]!.holes!.map((hole) => hole.map(({ x, y }) => `${x},${y}`).sort()),
    [["0.625,0.125", "0.625,0.25", "0.75,0.125", "0.75,0.25"]],
  );
});

void test("drops a module an exclusion covers entirely", (): void => {
  const placements = lay(ZONE, [rectangle(0, 0, 0.5, 0.5)]);
  assert.equal(
    placements.some((placement): boolean => placement.id === "field/t-0-0"),
    false,
  );
  assert.equal(placements.length, 7);
});

void test("refuses an occurrence id another zone already laid", (): void => {
  assert.throws(
    () => lay(ZONE, [], new Set(["field/t-0-0"])),
    /pattern occurrence id "field\/t-0-0" is ambiguous across zones and modules/,
  );
});

void test("refuses a lattice above the cell limit", (): void => {
  assert.throws(
    () => lay({ ...ZONE, period: { u: 0.001, v: 0.001 }, reach: { u: 0.001, v: 0.001 } }, []),
    /pattern zone "field" spans \d+ lattice cells, above the 1000000 cell limit/,
  );
});
