import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHarp as Harp } from "./AutoMovieArchetypeHarp";

// The foot reaches 0.1 m before the pillar at 0.62 m. The upper corner of the box's back lies 50 mm
// square to a box that climbs 0.77 m over 0.62 m, so 38.9 mm behind the origin.
test("stands the harp part on its foot and turns each pin", () =>
  assertObjectPart(Harp.part(), {
    kg: 9,
    size: [0.26, undefined, 0.758945],
    tolerance: 2e-3,
    bare: Harp.BUILD.pitches.map((pitch) => `pin${pitch}`),
  }));

test("weighs a harp part of stated sizes by its matter", () =>
  assertMatterMass(Harp.part({ height: 1.25 }), 9));

test("hangs the strings of the harp part plumb between the soundboard and their pins", () =>
  readObjects({ harp: Harp.part() }, ({ site }) => {
    // A tenth of the way from the pillar the neck's middle is 1.220907 m high, and the leaning
    // board's outer face 0.236725 m. Nine tenths of the way they are 1.06008 m and 0.852725 m.
    assertTriple(site("harp", "string48").at, [0, 0.728815625, 0.558], "longest string");
    assertTriple(site("harp", "string84").at, [0, 0.956402292, 0.062], "shortest string");
    assertTriple(site("harp", "string48").along, [0, 1, 0], "it runs up");
    assertTriple(site("harp", "shoulder").out, [0, 0, -1], "the box leans on the player");
  }));

test("keeps the pins of the harp part under the pitches of another set of strings", () =>
  assertTurnsAlone(Harp.part({ build: { pitches: [48, 60, 72] } }), ["pin48", "pin60", "pin72"]));
