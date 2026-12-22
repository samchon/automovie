import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeHoodie } from "./AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** A wide-necked hoodie over a 1.0 m chest, for a head 0.57 m round. */
const TORSO: AutoMovieArchetypeHoodie.IBase = {
  left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.24, passage: 0.22 },
  chest: quarters(0.25),
  chestEase: quarters(0.03),
  hip: quarters(0.23),
  hipEase: quarters(0.04),
  levels: [],
  allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
  density: 0.3,
  torso: 0.7,
  depth: 0.22,
  slope: 13,
  halfNeck: 0.1,
  frontDrop: 0.13,
  backDrop: 0.02,
  placket: 0.02,
  band: 0.05,
  segments: 8,
  head: 0.57,
  pocket: { level: 0.08, height: 0.2, width: 0.3, top: 0.2 },
};

const PULLOVER: AutoMovieArchetypeHoodie.IPullover = { ...TORSO, kind: "pullover" };
const ZIP_UP: AutoMovieArchetypeHoodie.IZipUp = {
  ...TORSO,
  kind: "zipUp",
  stations: [0.05, 0.2, 0.35, 0.5],
};

const SITES: readonly string[] = [
  "drawstringLeft", "drawstringRight", "hoodCrown", "hoodRimFront",
  "kangarooPocketLeft", "kangarooPocketRight", "leftCuffEdge", "rightCuffEdge",
  "wear",
];

function cut(params: AutoMovieArchetypeHoodie.IParams): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeHoodie.draft({ file: "src/models/garment/AutoMovieArchetypeHoodie.test.ts", line: 48, column: 21 }, params));
}

function closures(params: AutoMovieArchetypeHoodie.IParams, sites: readonly string[]): number {
  const result = cut(params);
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.sites.map(({ id }) => id).sort(), [...sites].sort());
  return result.value.closures.length;
}

describe("AutoMovieArchetypeHoodie", (): void => {
  it("sews the front of a pullover shut", (): void => {
    assert.equal(closures(PULLOVER, SITES), 0);
  });

  it("closes a zip-up at every tooth and at the corner of its hood", (): void => {
    assert.equal(closures(ZIP_UP, [...SITES, "zip"]), ZIP_UP.stations.length + 1);
  });

  it("cuts the same hood whether it is put on up or down", (): void => {
    const down = cut(PULLOVER);
    const up = cut({ ...PULLOVER, hoodUp: true });
    assert.ok(down.success && up.success);
    assert.deepEqual(up.value.outlines, down.value.outlines);
    assert.notDeepEqual(up.value.placements, down.value.placements);
  });

  it("refuses a neck the head cannot pass, but not on a zip-up", (): void => {
    const narrow = { halfNeck: 0.08, frontDrop: 0.06 };
    assert.ok(!cut({ ...PULLOVER, ...narrow }).success);
    assert.ok(cut({ ...ZIP_UP, ...narrow }).success);
  });

  it("refuses a pocket that cannot lie on the front", (): void => {
    const refused: readonly (readonly [string, Partial<AutoMovieArchetypeHoodie.IPocket>])[] = [
      ["$.pocket.top", { top: 0.31 }],
      ["$.pocket.top", { top: 0.03 }],
      ["$.pocket.level", { level: -0.01 }],
      ["$.pocket.height", { height: 0.5 }],
      ["$.pocket.width", { width: 0.6 }],
    ];
    for (const [path, change] of refused) {
      const result = cut({ ...PULLOVER, pocket: { ...TORSO.pocket, ...change } });
      assert.ok(!result.success, path);
      assert.ok(result.errors.some((error) => error.path === path), JSON.stringify(result.errors));
    }
  });
});
