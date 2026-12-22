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
  left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.28, passage: 0.22 },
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
  tailored: { width: 0.08, lapel: 0.09, notch: 0.03 },
  shawl: { width: 0.07 },
  shirt: { standHeight: 0.03, leafWidth: 0.05 },
} as const;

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

  it("refuses a measure its own collar, pocket or zipper cannot have", (): void => {
    const refused: readonly (readonly [string, AutoMovieArchetypeCoat.IParams])[] = [
      ["$.collar.notch", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, notch: 0.08 } }],
      ["$.collar.lapel", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, lapel: 0.04 } }],
      ["$.collar.width", { ...TORSO, kind: "cardigan", collar: { width: 0 } }],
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
