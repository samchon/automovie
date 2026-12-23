import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeCoat } from "./AutoMovieArchetypeCoat";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** A hip-length coat over a 1.0 m chest, without the collar its kind has. */
const TORSO: AutoMovieArchetypeCoat.IBase = {
  left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.28, passage: 0.22, lowered: 0, forward: 0 },
  chest: quarters(0.25),
  chestEase: quarters(0.03),
  hip: quarters(0.23),
  hipEase: quarters(0.04),
  levels: [],
  allowance: { seam: 0.01, neck: 0.01, hem: 0.04, cuff: 0.03 },
  density: 0.3,
  torso: 0.75,
  depth: 0.22,
  slope: 13,
  halfNeck: 0.08,
  frontDrop: 0.08,
  backDrop: 0.02,
  placket: 0.02,
  band: 0.04,
  stations: [0.1, 0.25, 0.4, 0.55],
  segments: 8,
  pocket: { level: 0.25, centre: 0.13, width: 0.14, depth: 0.16 },
};

const COLLARS = {
  tailored: { width: 0.08, standHeight: 0.03, lapel: 0.09, notch: 0.03 },
  shawl: { width: 0.07, standHeight: 0.03 },
  shirt: { standHeight: 0.03, leafWidth: 0.05 },
} as const;

/** As long as the hem above, so its ends meet in front. */
const BELT: AutoMovieArchetypeCoat.IBelt = { level: 0.45, width: 0.04, girth: 1.08 };

const KINDS: readonly AutoMovieArchetypeCoat.IParams[] = [
  { ...TORSO, kind: "blazer", collar: COLLARS.tailored },
  { ...TORSO, kind: "overcoat", collar: COLLARS.tailored, torso: 0.95 },
  { ...TORSO, kind: "trench", collar: COLLARS.tailored, torso: 1.1 },
  { ...TORSO, kind: "cardigan", collar: COLLARS.shawl },
  { ...TORSO, kind: "casualJacket", collar: COLLARS.shirt },
];

/** The places every coat gives a hand, besides its lapels. */
const SITES: readonly string[] = [
  "collarBack", "collarLeft", "collarRight", "frontEdgeLeft", "frontEdgeRight",
  "hemCenterBack", "hemLeft", "hemRight", "leftCuffEdge", "leftSleeveOpening",
  "pocketLeft", "pocketRight", "rightCuffEdge", "rightSleeveOpening", "wear",
];

function cut(params: AutoMovieArchetypeCoat.IParams): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeCoat.draft({ file: "src/models/garment/AutoMovieArchetypeCoat.test.ts", line: 55, column: 21 }, params));
}

function sites(params: AutoMovieArchetypeCoat.IParams): string[] {
  const result = cut(params);
  assert.ok(result.success, JSON.stringify(result));
  return result.value.sites.map(({ id }) => id).sort();
}

describe("AutoMovieArchetypeCoat", (): void => {
  it.each(KINDS.map((params) => [params.kind, params] as const))(
    "cuts a %s and names where hands take it",
    (kind, params): void => {
      const lapels = kind === "casualJacket" ? ["topButton"] : ["lapelLeft", "lapelRight"];
      assert.deepEqual(sites(params), [...SITES, ...lapels].sort());
    },
  );

  it("gives a zipped front one pull", (): void => {
    assert.equal(sites({ ...KINDS[3]!, zip: true }).filter((id) => id === "zipPull").length, 1);
  });

  it("turns every collar down along one line from front to front", (): void => {
    for (const params of KINDS) {
      const result = cut(params);
      assert.ok(result.success, JSON.stringify(result));
      const { particles, folds } = result.value.topology!;
      assert.ok(folds!.every(({ degrees, edges }) => degrees === 180 && edges.length > 0));
      const uses: Map<number, number> = new Map();
      for (const corner of folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
        uses.set(corner, (uses.get(corner) ?? 0) + 1);
      // Every particle joins two edges of the line but the two at its ends.
      assert.deepEqual([...uses.values()].filter((count) => count !== 2), [1, 1], params.kind);
    }
  });

  it("holds a belt at a loop on each back and closes it in front", (): void => {
    const params: AutoMovieArchetypeCoat.IParams = { ...KINDS[2]!, belt: BELT };
    assert.deepEqual(sites(params), [...SITES, "lapelLeft", "lapelRight", "beltLeft", "beltRight"].sort());
    const result = cut(params);
    assert.ok(result.success);
    const { closures, overlays, topology, pattern: { panels } } = result.value;
    assert.deepEqual(closures.map(({ id }) => id).filter((id) => id.startsWith("belt")), ["belt", "belt.lower"]);
    assert.deepEqual(overlays.map(({ id, panel, side }) => [id, panel, side]),
      [["left.loop", "left.back", "outer"], ["right.loop", "right.back", "outer"]]);
    for (const { points } of overlays) {
      assert.ok(points.every(({ y }) => Math.abs(y - BELT.level) < 1e-12));
      assert.ok(Math.abs(Math.abs(points[0]!.x - points[1]!.x) - BELT.width) < 1e-12);
    }
    // The strips are as long together as the belt goes round.
    const strips = panels.filter(({ id }) => id === "belt" || id.endsWith(".belt")).map(({ id }) => id);
    const { flat, panels: owners } = topology!;
    const length: number = strips.reduce((sum, id) => {
      const xs: number[] = flat.flatMap(({ x }, i) => owners[i] === id ? [x] : []);
      return sum + Math.max(...xs) - Math.min(...xs);
    }, 0);
    assert.ok(Math.abs(length - BELT.girth) < 1e-9, `${length}`);
  });

  it("refuses a measure its own collar, pocket, belt or zipper cannot have", (): void => {
    const refused: readonly (readonly [string, AutoMovieArchetypeCoat.IParams])[] = [
      ["$.collar.notch", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, notch: 0.08 } }],
      ["$.collar.lapel", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, lapel: 0.04 } }],
      ["$.collar.width", { ...TORSO, kind: "cardigan", collar: { ...COLLARS.shawl, width: 0 } }],
      ["$.collar.standHeight", { ...TORSO, kind: "cardigan", collar: { ...COLLARS.shawl, standHeight: 0 } }],
      ["$.collar.standHeight", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, standHeight: 0.05 } }],
      ["$.belt.level", { ...KINDS[0]!, belt: { ...BELT, level: 0.6 } }],
      ["$.belt.width", { ...KINDS[0]!, belt: { ...BELT, width: 0 } }],
      ["$.belt.girth", { ...KINDS[0]!, belt: { ...BELT, girth: 0.3 } }],
      ["$.pocket.level", { ...KINDS[0]!, pocket: { ...TORSO.pocket, level: 0.1 } }],
      ["$.pocket.centre", { ...KINDS[0]!, pocket: { ...TORSO.pocket, centre: 0.05 } }],
      ["$.pocket.depth", { ...KINDS[0]!, pocket: { ...TORSO.pocket, depth: 0 } }],
      ["$.stations", { ...KINDS[0]!, zip: true, stations: [] }],
    ];
    for (const [path, params] of refused) {
      const result = cut(params);
      assert.ok(!result.success, path);
      assert.ok(result.errors.some((error) => error.path === path), JSON.stringify(result.errors));
    }
  });
});
