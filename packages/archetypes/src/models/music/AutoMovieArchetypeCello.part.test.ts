import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

const PEGS: readonly string[] = [1, 2, 3, 4].map((n) => `string${n}Peg`);
const LOOSE = { endpinScrew: 180 } as const;

// A pin of 0.3 m, a body of 0.755 m, a neck of 0.29 m and a pegbox of 0.116 m, over which the
// scroll reaches 38.25 mm. The strings cross the bridge 90 mm before a body 120 mm deep.
test("stands the cello part on its endpin, which slides once its screw is loose", () =>
  assertObjectPart(AutoMovieArchetypeCello.part({ kind: "cello" }), {
    kg: 4,
    size: [0.44, 1.49925, 0.21096],
    tolerance: 2e-3,
    bare: [...PEGS, "endpinScrew"],
    after: { endpinDraw: LOOSE },
  }));

test("weighs a cello part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeCello.part({ kind: "cello", bodyLength: 0.755 }), 4));

test("draws the endpin of the cello part in and leaves its strings", () =>
  readObjects({ cello: AutoMovieArchetypeCello.part({ kind: "cello" }) }, ({ site }) => {
    assertTriple(site("cello", "endpin").at, [0, 0, 0], "endpin out");
    const drawn = { ...LOOSE, endpinDraw: 0.27 };
    assertTriple(site("cello", "endpin", drawn).at, [0, 0.27, 0], "endpin in");
    // The octave stands half way between the bridge at 0.655 m and the nut at 1.345 m, on a line
    // from 18 mm aside and 150 mm before the ribs to 11.7 mm and 73.5 mm at the nut's far edge.
    const octave = [0.014880517, 1, 0.11212056] as const;
    assertTriple(site("cello", "string1Stop12").at, octave, "octave");
    assertTriple(site("cello", "string1Stop12", drawn).at, octave, "octave with the pin in");
    // The board ends 58 cm below the nut, 11 cm over the bridge.
    assertTriple([0, site("cello", "string4Bow").at[1], 0], [0, 0.71, 0], "bow");
  }));

test("turns each peg of the cello part alone", () =>
  assertTurnsAlone(AutoMovieArchetypeCello.part({ kind: "cello" }), PEGS));

// The winding round the stick stands highest, and the frog is 1.2 sticks wide.
test("lays the cello bow part on its hair and turns its screw to both limits", () =>
  assertObjectPart(AutoMovieArchetypeCello.part({ kind: "bow" }), {
    kg: 0.08,
    size: [0.71, 0.02972, 0.0108],
    tolerance: 1e-4,
    bare: ["screwTurn"],
  }));

test("weighs a cello bow part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeCello.part({ kind: "bow", length: 0.71 }), 0.08));

test("ends the hair of the cello bow part at its frog and its head", () =>
  readObjects({ bow: AutoMovieArchetypeCello.part({ kind: "bow" }) }, ({ site }) => {
    // Behind the hair lie a screw of 13.75 mm and a frog of 55 mm, before it a head of 10.8 mm.
    const [frog, tip] = [site("bow", "hairFrog"), site("bow", "hairTip")];
    assertTriple(frog.at, [-0.28625, 0, 0], "hair at the frog");
    assertTriple(tip.at, [0.3442, 0, 0], "hair at the head");
    for (const end of [frog, tip]) {
      assertTriple(end.out, [0, -1, 0], "it faces the string");
      assertTriple(end.along, [1, 0, 0], "it runs to the tip");
    }
  }));

test("a stated endpin raises the cello's bouts while the bow spans the frog and head", () =>
  readObjects({
    cello: AutoMovieArchetypeCello.part({
      kind: "cello", endpinLength: 0.24, bodyLength: 0.76, upperBout: 0.36,
      build: { kneeContact: 0.14 }, kg: 3.9,
    }),
    bow: AutoMovieArchetypeCello.part({
      kind: "bow", length: 0.72, stickDiameter: 0.01, hairDrop: 0.02, frogLength: 0.06,
      build: { head: 1.1, screw: { length: 0.2, turn: 360 } }, kg: 0.082,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("cello", "leftUpperBout").at, [0.18, 0.8404, 0], "left knee");
    assertTriple(site("cello", "rightUpperBout").at, [-0.18, 0.8404, 0], "right knee");
    assertTriple(site("bow", "hairFrog").at, [-0.288, 0, 0], "12 mm screw and 60 mm frog");
    assertTriple(site("bow", "hairTip").at, [0.349, 0, 0], "11 mm head");
    assert.ok(Math.abs(weigh("cello").mass - 3.9) <= 1e-9);
    assert.ok(Math.abs(weigh("bow").mass - 0.082) <= 1e-9);
  }));
