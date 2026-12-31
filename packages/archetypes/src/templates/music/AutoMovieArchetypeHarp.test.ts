import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHarp } from "./AutoMovieArchetypeHarp";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";

// The foot reaches 0.1 m before the pillar at 0.62 m. The upper corner of the box's back lies 50 mm
// square to a box that climbs 0.77 m over 0.62 m, so 38.9 mm behind the origin.
test("stands the harp part on its foot and turns each pin", () =>
  assertObjectPart(AutoMovieArchetypeHarp.part(), {
    kg: 9,
    size: [0.26, undefined, 0.758945],
    tolerance: 2e-3,
    bare: AutoMovieArchetypeHarp.BUILD.pitches.map((pitch) => `pin${pitch}`),
  }));

test("weighs a harp part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeHarp.part({ height: 1.25 }), 9));

test("hangs the strings of the harp part plumb between the soundboard and their pins", () => {
  const harp = AutoMovieArchetypeHarp.part();
  assert.notEqual(harp.base, "drawn");
  assert.ok(!("drawn" in harp.uses));
  readObjects({ harp }, ({ site }) => {
    // A tenth of the way from the pillar the neck's middle is 1.220907 m high, and the leaning
    // board's outer face 0.236725 m. Nine tenths of the way they are 1.06008 m and 0.852725 m.
    assertTriple(site("harp", "string48").at, [0, 0.728815625, 0.558], "longest string");
    assertTriple(site("harp", "string84").at, [0, 0.956402292, 0.062], "shortest string");
    assertTriple(site("harp", "string48").along, [0, 1, 0], "it runs up");
    assertTriple(site("harp", "shoulder").out, [0, 0, -1], "the box leans on the player");
  });
});

test("keeps the pins of the harp part under the pitches of another set of strings", () =>
  assertTurnsAlone(AutoMovieArchetypeHarp.part({ build: { pitches: [48, 60, 72] } }), ["pin48", "pin60", "pin72"]));

test("moving the harp row shifts its strings while longer pins change only the hardware", () => {
  const build = { pitches: [48, 60, 72], row: { from: 0.25, to: 0.75 } };
  const sizes = { depth: 0.62, build };
  const pins = { ...AutoMovieArchetypeHarp.BUILD.pins, out: AutoMovieArchetypeHarp.BUILD.pins.out + 0.25 };
  readObjects({
    base: AutoMovieArchetypeHarp.part(sizes),
    row: AutoMovieArchetypeHarp.part({ ...sizes, build: { ...build, row: { from: 0.15, to: 0.75 } } }),
    longer: AutoMovieArchetypeHarp.part({ ...sizes, build: { ...build, pins } }),
  }, ({ site, weigh }) => {
    for (const [name, z, moved] of [
      ["string48", 0.465, 0.527], ["string60", 0.31, 0.341], ["string72", 0.155, 0.155],
    ] as const) {
      const original = site("base", name).at;
      assert.ok(Math.abs(original[2] - z) <= 1e-9);
      assert.ok(Math.abs(site("row", name).at[2] - moved) <= 1e-9);
      assertTriple(site("longer", name).at, original, name);
    }
    assert.ok(weigh("longer").mass > weigh("base").mass);
    assertTriple(site("row", "shoulder").at, site("base", "shoulder").at, "fixed sound box");
  });
});

test("an authored neck bend lowers the central string twice as far as the outer pair", () => {
  const build = { pitches: [48, 60, 72], row: { from: 0.25, to: 0.75 } };
  readObjects({
    straight: AutoMovieArchetypeHarp.part({ depth: 0.62, build: { ...build, neck: [] } }),
    bent: AutoMovieArchetypeHarp.part({ depth: 0.62, kg: 8.7, build: { ...build, neck: [{ at: 0.5, rise: -0.1 }] } }),
  }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("bent").mass - 8.7) <= 1e-9);
    // The string contacts are at mid-length. The lower ends stay on the board.
    for (const [name, drop] of [
      ["string48", 0.0155], ["string60", 0.031], ["string72", 0.0155],
    ] as const) {
      const [x, y, z] = site("straight", name).at;
      assertTriple(site("bent", name).at, [x, y - drop, z], name);
    }
  });
});
