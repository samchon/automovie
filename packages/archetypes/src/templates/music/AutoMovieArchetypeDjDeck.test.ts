import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDjDeck } from "./AutoMovieArchetypeDjDeck";

type Triple = readonly [number, number, number];

/** The tops of a fader and of a knob over the floor, and the four rows of controls. */
const CAP: number = 0.06732;
const KNOB: number = 0.0742;

/** Each control with a value, and where the top of what it moves lies at rest and then. */
const CONTROLS: Readonly<Record<string, readonly [value: number, rest: Triple, moved: Triple]>> = {
  leftPlatter: [90, [-0.2112, 0.07516, -0.033], [-0.2112, 0.07516, -0.033]],
  rightPlatter: [90, [0.2112, 0.07516, -0.033], [0.2112, 0.07516, -0.033]],
  crossfader: [0.03, [0, CAP, 0.1254], [0.03, CAP, 0.1254]],
  channelFaderLeft: [0.03, [-0.0396, CAP, 0.0495], [-0.0396, CAP, 0.0195]],
  channelFaderRight: [-0.03, [0.0396, CAP, 0.0495], [0.0396, CAP, 0.0795]],
  eqHighLeft: [90, [-0.0396, KNOB, -0.1188], [-0.0396, KNOB, -0.1188]],
  eqMidLeft: [90, [-0.0396, KNOB, -0.0792], [-0.0396, KNOB, -0.0792]],
  eqLowLeft: [90, [-0.0396, KNOB, -0.0396], [-0.0396, KNOB, -0.0396]],
  eqHighRight: [90, [0.0396, KNOB, -0.1188], [0.0396, KNOB, -0.1188]],
  eqMidRight: [90, [0.0396, KNOB, -0.0792], [0.0396, KNOB, -0.0792]],
  eqLowRight: [90, [0.0396, KNOB, -0.0396], [0.0396, KNOB, -0.0396]],
  cueLeft: [0.002, [-0.2112, 0.058, 0.143], [-0.2112, 0.056, 0.143]],
  cueRight: [0.002, [0.2112, 0.058, 0.143], [0.2112, 0.056, 0.143]],
};

// The mark on a platter stands highest.
test("stands the console part on its feet and moves every control to both ends", () =>
  assertObjectPart(AutoMovieArchetypeDjDeck.part(), { kg: 5, size: [0.66, 0.07606, 0.33], tolerance: 1e-4 }));

test("weighs a console part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeDjDeck.part({ width: 0.66 }), 5));

test("moves each control of the console part apart from its neighbours", () =>
  readObjects({ it: AutoMovieArchetypeDjDeck.part() }, ({ site }) => {
    for (const [control, [value, rest, moved]] of Object.entries(CONTROLS)) {
      assertTriple(site("it", control).at, rest, `${control} at rest`);
      const turned: boolean = value === 90;
      for (const name of Object.keys(CONTROLS)) {
        const now = site("it", name, { [control]: value });
        const own: boolean = name === control;
        assertTriple(now.at, own ? moved : CONTROLS[name]![1], `${name} by ${control}`);
        // A quarter turn about +Y takes +X to -Z.
        assertTriple(now.along, own && turned ? [0, 0, -1] : [1, 0, 0], `${name} turned by ${control}`);
      }
    }
  }));

test("a wider deck separates the platters and admits the full custom fader throw", () =>
  readObjects({
    deck: AutoMovieArchetypeDjDeck.part({
      width: 0.7, depth: 0.36, height: 0.06, platterDiameter: 0.18, platterHeight: 0.02,
      faderTravel: 0.08, buttonSize: 0.021, buttonTravel: 0.003, knobDiameter: 0.018,
      build: { spindleHeight: 0.15 }, kg: 3.8,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("deck", "leftPlatter").at, [-0.224, 0.083, -0.036], "left");
    assertTriple(site("deck", "rightPlatter").at, [0.224, 0.083, -0.036], "right");
    for (const limit of [-0.04, 0.04])
      assert.ok(Math.abs(site("deck", "crossfader", { crossfader: limit }).at[0] - limit) < 1e-9);
    assert.throws(() => site("deck", "crossfader", { crossfader: 0.041 }));
    assert.ok(Math.abs(weigh("deck").mass - 3.8) <= 1e-9);
  }));
