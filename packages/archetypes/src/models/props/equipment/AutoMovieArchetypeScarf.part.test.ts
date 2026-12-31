import assert from "node:assert/strict";
import { test } from "vitest";

import { assertBoundPart } from "../../../internal/test/archetypes/assertBoundPart";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScarf } from "./AutoMovieArchetypeScarf";

test.each(["flat", "drapedOpen", "singleLoop", "parisKnot"] as const)(
  "keeps the area weight of the %s scarf with a named cloth size",
  (drape) => {
    const cloth = { drape, length: 1.8, width: 0.25, thickness: 0.003, arealMass: 0.32 };
    // The same 0.45 square metres of fabric, whether folded or spread.
    for (const key of ["length", "width"] as const)
      assertBoundPart("m", cloth[key], (size) => AutoMovieArchetypeScarf.part({ ...cloth, [key]: size }), {
        mass: 0.144,
        sites: {},
      });
    assertBoundPart("m", cloth.width, (width) => AutoMovieArchetypeScarf.part({ ...cloth, width, kg: 0.2 }), {
      mass: 0.2,
      sites: {},
    });
    assertPartColorChange((color) => AutoMovieArchetypeScarf.part({ ...cloth, color }));
  },
);

test("conserves scarf length when either the opening or the roll changes", () => {
  for (const [turn, neckRadius, gatherDiameter, radius] of [
    [180, 0.07, 0.02, 0.08], [180, 0.08, 0.02, 0.09],
    [180, 0.07, 0.04, 0.09], [270, 0.07, 0.02, 0.08],
  ] as const) {
    const scarf = AutoMovieArchetypeScarf.part({
      drape: "drapedOpen", turn, neckRadius, gatherDiameter,
      length: 1.8, leftTailLength: 0.65, tailWidth: 0.08,
    });
    readObjects({ scarf }, ({ site }) => {
      const y = site("scarf", "wear").at[1] - gatherDiameter / 2;
      const x = turn === 180 ? radius : radius * Math.SQRT1_2;
      const z = turn === 180 ? 0 : x;
      assertTriple(site("scarf", "leftRoot").at, [x, y, z], "left seam");
      assertTriple(site("scarf", "rightRoot").at, [-x, y, z], "right seam");
      const left = y - site("scarf", "leftTail").at[1];
      const right = y - site("scarf", "rightTail").at[1];
      assertNear(left, 0.65, "left drop");
      const wrap = (turn === 180 ? 1 : 1.5) * Math.PI * radius;
      assertNear(left + wrap + right, 1.8, "uncut cloth");
    });
  }
});

test("cuts the scarf knot corners without changing the folded tail thickness", () => {
  for (const knotCut of [0.005, 0.015]) {
    const scarf = AutoMovieArchetypeScarf.part({
      drape: "parisKnot", knotSize: 0.08, knotCut, neckRadius: 0.07,
      width: 0.24, thickness: 0.003, tailWidth: 0.08, leftTailLength: 0.18, length: 2,
    });
    readPartPieces(scarf, (extent, points) => {
      const knot = extent("knot");
      assertNear(knot.z.high, 0.15, "knot face");
      assertNear(knot.x.size, 0.08, "knot width");
      const corner = Math.max(...points("knot").map(([x, , z]) => x + z));
      assertNear(corner, 0.19 - knotCut, "bevel along the front diagonal");
      for (const tail of ["left-tail", "right-tail"]) {
        assertNear(extent(tail).x.size, 0.08, "tail width");
        assertNear(extent(tail).z.size, 0.009, "three layers");
      }
    });
  }
});

test.each(AutoMovieArchetypeScarf.CHOICES.drape)(
  "declares a %s scarf standing on y = 0 at its areal mass",
  (drape) => {
    const ref = AutoMovieArchetypeScarf.REFERENCE[drape];
    const part = AutoMovieArchetypeScarf.part({ drape } as AutoMovieArchetypeScarf.IPartParams);
    assertObjectPart(part, {
      kg: ref.length * ref.width * ref.arealMass,
      tolerance: 2e-3,
    });
  },
);

test("drops both tails from the ends of a three-quarter wrap", () => {
  const scarf = AutoMovieArchetypeScarf.part({
    drape: "drapedOpen", turn: 270, neckRadius: 0.07, gatherDiameter: 0.02,
  });
  readObjects({ scarf }, ({ site }) => {
    const y = site("scarf", "wear").at[1] - 0.01;
    const d = 0.08 * Math.SQRT1_2;
    assertTriple(site("scarf", "leftRoot").at, [d, y, d], "left end");
    assertTriple(site("scarf", "rightRoot").at, [-d, y, d], "right end");
  });
});

test("exposes parisKnot knot site and supports yielding sheet on flat and worn scarves", () => {
  const flat = AutoMovieArchetypeScarf.part({
    drape: "flat",
    sheet: { fabric: { bending: 1e-4 }, source: "wool" },
  });
  const refFlat = AutoMovieArchetypeScarf.REFERENCE.flat;
  assertObjectPart(flat, { kg: refFlat.length * refFlat.width * refFlat.arealMass, tolerance: 2e-3 });
  assert.deepEqual(
    Object.keys(flat.sites!).sort(),
    ["knot", "leftTail", "neckFront", "rightTail", "wear"],
  );

  const paris = AutoMovieArchetypeScarf.part({
    drape: "parisKnot",
    sheet: { fabric: { bending: 1e-4 }, source: "wool" },
  });
  const refParis = AutoMovieArchetypeScarf.REFERENCE.parisKnot;
  assertObjectPart(paris, {
    kg: refParis.length * refParis.width * refParis.arealMass,
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(paris.sites!).sort(),
    ["knot", "leftRoot", "leftTail", "rightRoot", "rightTail", "wear"],
  );
  return readObjects({ paris }, ({ site }) => {
    assertTriple(site("paris", "knot").out, [0, 0, 1], "knot out");
    assertTriple(site("paris", "leftTail").out, [0, -1, 0], "leftTail out");
  });
});
