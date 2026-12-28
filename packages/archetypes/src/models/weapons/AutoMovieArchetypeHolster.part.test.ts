import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHolster as Holster } from "./AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword as Sword } from "./AutoMovieArchetypeSword";

const INCH = 0.0254;

// The scabbard stands 15 mm longer and 20 mm wider than the Knight's blade, its throat 6 mm more. The
// box is the 1841 manual's with its loops at its back.
test.each([
  ["holster", Holster.part(), 0.22, [0.05, 0.22, 0.07], -0.19],
  ["scabbard", Holster.part({ kind: "scabbard" }), 0.45, [0.026, 0.815, 0.0784], 0],
  ["sheath", Holster.part({ kind: "sheath" }), 0.1, [0.022, 0.34, 0.051], 0],
  ["quiver", Holster.part({ kind: "quiver" }), 0.65, [0.09, 0.5, 0.09], 0],
  [
    "pouch",
    Holster.part({ kind: "pouch" }),
    0.45,
    [1.6 * INCH + 0.011, 5.8 * INCH + 0.004, 8.5 * INCH],
    0,
  ],
] as const)("hangs the %s at its reference size and mass", (_, part, kg, size, foot) =>
  assertObjectPart(part, { kg, size, foot }),
);

test("gives each carrier every place and control of its create", () => {
  const slots = (count: number) => Array.from({ length: count }, (_, k) => `slot${k + 1}`);
  const cases = [
    ["holster", Holster.part(), ["belt", "mount"], []],
    ["strapped holster", Holster.part({ strap: {} }), ["belt", "mount", "snap"], ["snap"]],
    ["scabbard", Holster.part({ kind: "scabbard" }), ["belt", "mouth"], []],
    ["sheath", Holster.part({ kind: "sheath" }), ["belt", "mouth"], []],
    ["quiver", Holster.part({ kind: "quiver" }), ["belt", "mount", "strap", ...slots(12)], []],
    ["pouch", Holster.part({ kind: "pouch" }), ["belt", "lid", "strap", ...slots(20)], ["lid"]],
  ] as const;
  for (const [name, part, sites, controls] of cases) {
    assert.deepEqual(Object.keys(part.sites!).sort(), [...sites].sort(), name);
    assert.deepEqual(Object.keys(part.controls ?? {}), controls, name);
  }
});

test("lowers a holster's mouth with its ride and swings its strap away from the wearer", () =>
  readObjects(
    { mid: Holster.part({ strap: {} }), low: Holster.part({ model: "lowRide" }) },
    ({ site }) => {
      // The butt stands 5 cm over the mouth, and the pouch begins at the front of the loop.
      assertTriple(site("mid", "mount").at, [0.025, -0.05, 0], "mid ride");
      assertTriple(site("low", "mount").at, [0.025, -0.05 - 1.5 * INCH, 0], "low ride");
      assertTriple(site("mid", "belt").out, [-1, 0, 0], "the wearer's side");
      const closed = site("mid", "snap").at;
      assertTriple(closed, [0.026, -0.05 + 0.6 * 0.05, 0], "over the butt");
      const open = site("mid", "snap", { snap: 150 }).at;
      assert.ok(open[0] > 0.047 && open[1] < closed[1], `${open.join(", ")}`);
    },
  ));

test("makes a scabbard 15 mm longer than the blade of its sword", () =>
  readObjects(
    {
      crecy: Sword.part({ kind: "longsword", model: "crecy" }),
      crecyScabbard: Holster.part({ kind: "scabbard", blade: "crecy" }),
      katana: Sword.part({ kind: "katana" }),
      katanaScabbard: Holster.part({ kind: "scabbard", blade: "katana" }),
      dagger: Sword.part({ kind: "dagger" }),
      daggerScabbard: Holster.part({ kind: "sheath", blade: "dagger" }),
    },
    ({ site }) => {
      for (const blade of ["crecy", "katana", "dagger"]) {
        // A curved blade is as long as the straight line from its shoulder to its point.
        const long: number = Math.hypot(...site(blade, "tip").at);
        const spare: number = site(`${blade}Scabbard`, "mouth").at[1] - long;
        assert.ok(Math.abs(spare - 0.015) <= 1e-6, `${blade}: ${spare}`);
      }
    },
  ));

test("stands the arrows apart on a quiver's bottom", () =>
  readObjects({ quiver: Holster.part({ kind: "quiver" }) }, ({ site }) => {
    const places = Array.from({ length: 12 }, (_, k) => site("quiver", `slot${k + 1}`).at);
    places.forEach(([x, y, z], k) => {
      assert.ok(Math.abs(y - 0.003) <= 1e-9 && Math.hypot(x, z) < 0.042, `slot${k + 1}`);
      // An arrow is 9 mm thick at most.
      for (const other of places.slice(k + 1))
        assert.ok(Math.hypot(x - other[0], z - other[2]) > 0.009, `slot${k + 1}`);
    });
  }));

test("fills a cartridge box's tins by rows and opens its lid over its back", () =>
  readObjects(
    { box: Holster.part({ kind: "pouch" }), half: Holster.part({ kind: "pouch", slots: 10 }) },
    ({ site, sites, weigh }) => {
      const floor: number = (5.8 - 2.7) * INCH;
      const [near, far] = [(0.8 - 1.35 / 4) * INCH, (0.8 + 1.35 / 4) * INCH] as const;
      // The first tin is 2 in long for three rows of two, the second 1.35 in for two.
      assertTriple(site("box", "slot1").at, [near, floor, (-3.35 + 1 / 3) * INCH], "slot1");
      assertTriple(site("box", "slot2").at, [far, floor, (-3.35 + 1 / 3) * INCH], "slot2");
      assertTriple(site("box", "slot7").at, [near, floor, (-1.35 + 1.35 / 4) * INCH], "slot7");
      const open = site("box", "lid", { lid: 150 }).at;
      assert.ok(open[0] < 0 && open[1] > 5.8 * INCH, `${open.join(", ")}`);
      assert.equal(sites("half").filter((id) => id.includes("slot")).length, 10);
      // The cartridges are models of their own.
      assert.ok(Math.abs(weigh("half").mass - 0.45) <= 1e-9);
    },
  ));

test("weighs a changed carrier by its matter and a stated one as stated", () =>
  readObjects(
    {
      stated: Holster.part({ kind: "quiver", diameter: 0.1, kg: 0.7 }),
      own: Holster.part({ kind: "quiver", length: 0.5 }),
      longer: Holster.part({ kind: "quiver", length: 0.6 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.7) <= 1e-9);
      const more: number =
        MATTER_DENSITIES.leather * Math.PI * (0.045 * 0.045 - 0.042 * 0.042) * 0.1;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
