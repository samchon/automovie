import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

const PEGS: readonly string[] = [1, 2, 3, 4].map((n) => `string${n}Peg`);

// From the end button at 1.03 bodies to the scroll, whose middle stands 74.1 mm beyond the nut. The
// strings cross the bridge 33 mm over a body of 30 mm ribs between two plates.
test("lays the violin part on its back with its strings and pegs", () =>
  assertObjectPart(AutoMovieArchetypeViolin.part(), {
    kg: 0.45,
    size: [0.589975, 0.071371, 0.206],
    tolerance: 2e-3,
    bare: PEGS,
  }));

test("weighs a violin part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeViolin.part({ bodyLength: 0.355 }), 0.45));

test("stops a string of the violin part an octave up at half its length for either hand", () =>
  readObjects(
    { right: AutoMovieArchetypeViolin.part(), left: AutoMovieArchetypeViolin.part({ handed: "left" }), quarter: AutoMovieArchetypeViolin.part({ size: "1/4" }) },
    ({ site }) => {
      // The string leaves the bridge at x = -0.189, 71.37135 mm high and 17 mm aside, and ends on
      // the nut face at x = 0.138, 47.12635 mm high (0.05 bridge height above the board) and
      // 8.25 mm aside. Halfway: x = -0.0255, y = 0.05924885, z = 0.012625.
      const octave = [-0.0255, 0.05924885, 0.012625] as const;
      assertTriple(site("right", "string1Stop12").at, octave, "right first string");
      assertTriple(site("left", "string4Stop12").at, octave, "left fourth string");
      const mirrored = [octave[0], octave[1], -octave[2]] as const;
      assertTriple(site("right", "string4Stop12").at, mirrored, "right fourth string");
      assertTriple(site("left", "string1Stop12").at, mirrored, "left first string");
      assertTriple(
        site("right", "string1Stop12").along,
        [0.99690775, -0.07391446, -0.026675666],
        "it runs along the string toward the nut",
        1e-5,
      );
      assertTriple(
        site("right", "string1Stop12").out,
        [0.073940772, 0.997262635, 0],
        "it faces out of the belly",
        1e-5,
      );
      // The board covers 0.826 of the string, and the bow crosses half way along the rest.
      const [bow] = site("right", "string1Bow").at;
      assertTriple([bow, 0, 0], [-0.189 + 0.087 * 0.327, 0, 0], "bow");
      assertTriple(site("right", "string1Bow").at, [-0.160551, 0.069262035, 0.01623875], "bow on the string line");
      const [stop] = site("quarter", "string1Stop12").at;
      assertTriple([stop, 0, 0], [0.106 - 0.267 / 2, 0, 0], "octave of a quarter size");
    },
  ));

test("turns each peg of the violin part alone", () => assertTurnsAlone(AutoMovieArchetypeViolin.part(), PEGS));

test("a different scale moves the octave and the end of the fingerboard", () =>
  readObjects({
    fiddle: AutoMovieArchetypeViolin.part({
      neck: 0.13, scale: 0.32, bridgeSpacing: 0.035, nutSpacing: 0.017,
      build: { neck: { ...AutoMovieArchetypeViolin.BUILD.neck, length: 0.8 } }, kg: 0.49,
    }),
  }, ({ site, weigh }) => {
    // The bridge is 190 mm behind the neck root. The board leaves 64 mm free.
    assert.ok(Math.abs(site("fiddle", "string1Stop12").at[0] + 0.03) < 1e-9);
    assert.ok(Math.abs(site("fiddle", "string1Bow").at[0] + 0.158) < 1e-9);
    assert.ok(Math.abs(weigh("fiddle").mass - 0.49) <= 1e-9);
  }));

test("violin carries a hollow rib and two sound-hole openings on the belly alone", () => {
  const depth = 0.034;
  const part = AutoMovieArchetypeViolin.part({
    rib: 0.9 * depth,
    waist: 0.11,
    build: { plate: 0.05, soundHole: { across: 0.32, width: 0.04, length: 0.17 } },
    kg: 0.45,
  });
  for (const [key, count, factor] of [
    ["body", 1, 0.9],
    ["back", 0, 0.05],
    ["belly", 2, 0.05],
  ] as const) {
    const leaf = part.uses[key]?.part;
    assert.ok(leaf?.type === "leaf" && leaf.element.shape.type === "extrusion", key);
    assert.equal(leaf.element.shape.holes?.length ?? 0, count, key);
    assert.equal(typeof leaf.element.shape.depth, "number", key);
    assert.ok(Math.abs((leaf.element.shape.depth as number) - factor * depth) < 1e-9, key);
  }
});
