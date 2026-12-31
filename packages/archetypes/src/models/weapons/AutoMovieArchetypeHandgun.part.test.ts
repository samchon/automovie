import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";

const PISTOL = [
  "chamber", "ejection", "frontSight", "grip", "magazine", "magazineDrop", "mouth", "sight", "slide",
  "trigger", "triggerFace",
] as const;

// GLOCK's tables and Gun Tests' measurement. A grip is 3 cm wide, more than a slide, and a
// flintlock's lock stands out from its stock.
test.each([
  ["g17", AutoMovieArchetypeHandgun.part(), 0.708, [0.03, 0.139, 0.202]],
  ["loaded g17", AutoMovieArchetypeHandgun.part({ loaded: true }), 0.945, [0.03, 0.139, 0.202]],
  ["g19", AutoMovieArchetypeHandgun.part({ frame: "compact" }), 0.67, [0.03, 0.128, 0.185]],
  ["revolver", AutoMovieArchetypeHandgun.part({ frame: "revolver" }), 1.15666, [undefined, undefined, undefined]],
  ["flintlock", AutoMovieArchetypeHandgun.part({ frame: "flintlock", loaded: true }), 1.17945, [undefined, undefined, 0.397]],
] as const)("stands the handgun %s at its record's size and mass", (_, part, kg, size) =>
  assertObjectPart(part, { kg, size }),
);

test("gives each handgun frame every place and control of its create", () => {
  const cases = [
    ["fullSize", PISTOL, ["magazineDrop", "magazineRelease", "slide", "slideStop", "trigger"]],
    ["compact", PISTOL, ["magazineDrop", "magazineRelease", "slide", "slideStop", "trigger"]],
    [
      "revolver",
      [
        "chamber1", "chamber2", "chamber3", "chamber4", "chamber5", "chamber6", "cylinder",
        "frontSight", "gate", "grip", "hammer", "mouth", "sight", "trigger", "triggerFace",
      ],
      ["cylinder", "gate", "hammer", "trigger"],
    ],
    [
      "flintlock",
      ["cock", "frizzen", "frontSight", "grip", "mouth", "pan", "sight", "spur", "trigger", "triggerFace"],
      ["cock", "frizzen", "trigger"],
    ],
  ] as const;
  for (const [frame, sites, controls] of cases) {
    const part = AutoMovieArchetypeHandgun.part({ frame });
    assert.deepEqual(Object.keys(part.sites!).sort(), sites, frame);
    assert.deepEqual(Object.keys(part.controls!).sort(), controls, frame);
  }
});

test("draws a pistol's slide back with its sights and leaves its barrel", () =>
  readObjects({ g17: AutoMovieArchetypeHandgun.part() }, ({ site }) => {
    // The slide starts 2 cm behind the backstrap, and polymer sights stand 165 mm apart.
    assertTriple(site("g17", "sight").at, [0, 0.139, -0.01], "rear sight");
    assertTriple(site("g17", "frontSight").at, [0, 0.139, 0.155], "front sight");
    assertTriple(site("g17", "frontSight", { slide: 0.04 }).at, [0, 0.139, 0.115], "drawn back");
    assertTriple(site("g17", "mouth", { slide: 0.04 }).at, [0, 0.124, 0.182], "muzzle");
    assertTriple(site("g17", "trigger").at, [0, 0.091, 0.07], "trigger");
    assertTriple(site("g17", "trigger", { trigger: 0.0125 }).at, [0, 0.091, 0.0575], "pulled");
    assertTriple(site("g17", "magazineDrop", { magazineDrop: 0.111 }).at, [0, -0.111, 0.026], "magazine");
    assertTriple(site("g17", "magazine", { magazineDrop: 0.111 }).at, [0, 0, 0.026], "well");
  }));

test("brings the next chamber under the hammer as it is cocked", () =>
  readObjects({ gun: AutoMovieArchetypeHandgun.part({ frame: "revolver" }) }, ({ site }) => {
    const full: number = ((1.75 * 0.0254) / 0.045) * (180 / Math.PI);
    const places = [1, 2, 3, 4, 5, 6].map((k) => site("gun", `chamber${k}`).at);
    // The first one stands on the barrel's line, and the second to the shooter's right.
    assertTriple(places[0]!, [0, 5.5 * 0.0254 - 0.015, places[0]![2]], "first chamber");
    assert.ok(places[1]![0] < 0);
    const cocked = site("gun", "chamber1", { hammer: full }).at;
    const taken: number = places.findIndex((place) =>
      place.every((value, axis) => Math.abs(value - cocked[axis]!) <= 1e-9));
    assert.ok(taken === 1 || taken === 5, `chamber ${taken + 1}`);
    assert.ok(site("gun", "hammer", { hammer: full }).at[2] < site("gun", "hammer").at[2]);
    // The gate swings out to the right.
    assert.ok(site("gun", "gate", { gate: 90 }).at[0] < site("gun", "gate").at[0]);
  }));

test("keeps a flintlock's pan beside the touch hole while the cock is drawn", () =>
  readObjects({ gun: AutoMovieArchetypeHandgun.part({ frame: "flintlock" }) }, ({ site }) => {
    // The breech of a 9 in barrel lies 168.4 mm ahead of the backstrap, its line 125 mm high.
    const pan = [-0.03, 0.125 + 0.012 + 0.003, 0.1684 + 0.015] as const;
    assertTriple(site("gun", "pan").at, pan, "pan at rest");
    assertTriple(site("gun", "pan", { cock: 50, frizzen: 60 }).at, pan, "pan of a cocked gun");
    assertTriple(site("gun", "pan").out, [0, 1, 0], "the powder lies on it");
    assert.ok(site("gun", "spur", { cock: 50 }).at[2] < site("gun", "spur").at[2]);
    assert.ok(site("gun", "frizzen", { frizzen: 60 }).at[2] > site("gun", "frizzen").at[2]);
  }));

test("weighs a changed handgun by its matter and a stated one as stated", () =>
  readObjects(
    {
      stated: AutoMovieArchetypeHandgun.part({ width: 0.03, kg: 0.8, loaded: true, load: 0.1 }),
      own: AutoMovieArchetypeHandgun.part({ width: 0.03 }),
      wider: AutoMovieArchetypeHandgun.part({ width: 0.032 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.9) <= 1e-9);
      // Two millimetres more of a slide 202 mm long, less the port's 24 mm of its lower part.
      const more: number = 7850 * 0.001 * (2 * 0.202 * 0.0075 + (0.202 + 0.178) * 0.0205);
      assert.ok(Math.abs(weigh("wider").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
