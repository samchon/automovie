import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { listPublicNames } from "../../internal/test/part-changes/listPublicNames";
import { turnParent } from "../../internal/test/part-changes/turnParent";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const INCH = 0.0254;

test("hangs the holster from a thicker belt loop at an explicit ride", () => {
  const holster = AutoMovieArchetypeHolster.part({
    ride: -0.03, exposed: 0.04, depth: 0.16, width: 0.08, thickness: 0.05,
    wall: 0.004, loopThickness: 0.012, loopHeight: 0.07, loopWidth: 0.045,
  });
  readObjects({ holster }, ({ site }) =>
    assertTriple(site("holster", "mount").at, [0.031, -0.07, 0], "mouth"));
  readPartPieces(holster, (extent) => {
    const loop = extent("loop");
    assertTriple([loop.x.size, loop.y.size, loop.z.size], [0.012, 0.07, 0.045], "loop");
    const side = extent("wallLeft");
    assertTriple([side.x.size, side.y.low, side.z.size], [0.004, -0.23, 0.08], "pouch");
  });
});

test.each(["sheath", "scabbard"] as const)("keeps the opening through the lip of a %s", (kind) => {
  const carrier = AutoMovieArchetypeHolster.part({
    kind, length: 0.5, thickness: 0.03, width: 0.08, wall: 0.004, throat: 0.05, throatLip: 0.008,
  });
  readPartPieces(carrier, (extent) => {
    const throat = extent("throat");
    assertTriple([throat.x.size, throat.y.low, throat.z.size], [0.038, 0.45, 0.088], "lip");
    for (const name of ["throat", "wall"]) {
      assertNear(extent(`${name}Left`).x.low, 0.011, "clearance across");
      assertNear(extent(`${name}Front`).z.low, 0.036, "clearance along");
    }
  });
});

test("fits a wider flap above the box and places both belt loops on its back", () => {
  const box = AutoMovieArchetypeHolster.part({
    kind: "pouch", length: 0.2, thickness: 0.05, depth: 0.17, width: 0.22,
    wall: 0.004, flapThickness: 0.006, flapOpen: 115, build: { belt: 0.12, strap: 0.04, sheet: 0.001 },
  });
  readPartPieces(box, (extent) => {
    const lid = extent("lid");
    assertTriple([lid.x.size, lid.y.high, lid.z.size], [0.05, 0.176, 0.22], "flap");
    assertNear(extent("bottom").z.size, 0.192, "inside length");
    assertNear(extent("tins").y.size, 0.001, "sheet");
  });
  const moved = turnParent(box, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
  readObjects({ box, moved }, ({ site }) => {
    for (const lid of [0, 45, 115]) {
      for (const name of ["belt", "strap", "lid"]) {
        const [x, y, z] = site("box", name, { lid }).at;
        const [nx, ny, nz] = site("box", name, { lid }).out;
        assertTriple(site("moved", name, { lid }).at, [1 + z, 2 + x, 3 + y], name);
        assertTriple(site("moved", name, { lid }).out, [nz, nx, ny], name);
      }
    }
    assertNear(site("box", "belt").at[1], 0.12, "waist");
    assertNear(site("box", "strap").at[1], 0.04, "shoulder");
    assert.ok(site("box", "lid", { lid: 115 }).at[0] < 0);
  });
  readPart(box, ({ refuses }) => refuses({ lid: 116 }));
});

// The scabbard stands 15 mm longer and 20 mm wider than the Knight's blade, its throat 6 mm more. The
// box is the 1841 manual's with its loops at its back.
test.each([
  ["holster", AutoMovieArchetypeHolster.part(), 0.22, [0.05, 0.22, 0.07], -0.19],
  ["scabbard", AutoMovieArchetypeHolster.part({ kind: "scabbard" }), 0.45, [0.026, 0.815, 0.0784], 0],
  ["sheath", AutoMovieArchetypeHolster.part({ kind: "sheath" }), 0.1, [0.022, 0.34, 0.051], 0],
  ["quiver", AutoMovieArchetypeHolster.part({ kind: "quiver" }), 0.65, [0.09, 0.5, 0.09], 0],
  [
    "pouch",
    AutoMovieArchetypeHolster.part({ kind: "pouch" }),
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
    ["holster", AutoMovieArchetypeHolster.part(), ["belt", "mount"], []],
    ["strapped holster", AutoMovieArchetypeHolster.part({ strap: {} }), ["belt", "mount", "snap"], ["snap"]],
    ["scabbard", AutoMovieArchetypeHolster.part({ kind: "scabbard" }), ["belt", "mouth"], []],
    ["sheath", AutoMovieArchetypeHolster.part({ kind: "sheath" }), ["belt", "mouth"], []],
    ["quiver", AutoMovieArchetypeHolster.part({ kind: "quiver" }), ["belt", "mount", "strap", ...slots(12)], []],
    ["pouch", AutoMovieArchetypeHolster.part({ kind: "pouch" }), ["belt", "lid", "strap", ...slots(20)], ["lid"]],
  ] as const;
  for (const [name, part, sites, controls] of cases) {
    readObjects({ carrier: part }, (fixture) =>
      assert.deepEqual([...fixture.sites("carrier")].sort(), [...sites].sort(), name),
    );
    assert.deepEqual(listPublicNames(part, "controls"), controls, name);
  }
});

test("lowers a holster's mouth with its ride and swings its strap away from the wearer", () =>
  readObjects(
    { mid: AutoMovieArchetypeHolster.part({ strap: {} }), low: AutoMovieArchetypeHolster.part({ model: "lowRide" }) },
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
      crecy: AutoMovieArchetypeSword.part({ kind: "longsword", model: "crecy" }),
      crecyScabbard: AutoMovieArchetypeHolster.part({ kind: "scabbard", blade: "crecy" }),
      katana: AutoMovieArchetypeSword.part({ kind: "katana" }),
      katanaScabbard: AutoMovieArchetypeHolster.part({ kind: "scabbard", blade: "katana" }),
      dagger: AutoMovieArchetypeSword.part({ kind: "dagger" }),
      daggerScabbard: AutoMovieArchetypeHolster.part({ kind: "sheath", blade: "dagger" }),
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

test("keeps the carrier when a slot count or a row is refused", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const quiver = buildPart(compiler, AutoMovieArchetypeHolster.part({ kind: "quiver", slots: 1.5 }));
    assert.deepEqual(quiver.told, [["slots", 1.5]]);
    assert.deepEqual(quiver.sites, ["belt", "mount", "strap"]);
    const full = buildPart(compiler, AutoMovieArchetypeHolster.part({ kind: "pouch", slots: 21 }));
    assert.deepEqual(full.told, [["slots", 21]]);
    assert.deepEqual(full.sites, ["belt", "lid", "strap"]);
    const { tins } = AutoMovieArchetypeHolster.BOX_BUILD;
    const partial = buildPart(compiler, AutoMovieArchetypeHolster.part({
      kind: "pouch",
      slots: 1,
      build: {
        tins: {
          ...tins,
          tins: tins.tins.map((tin, index) => index === 0 ? { ...tin, rows: 2.5 } : tin),
        },
      },
    }));
    assert.deepEqual(partial.told, [["rows0", 2.5]]);
    assert.deepEqual(partial.sites, ["belt", "lid", "slot1", "strap"]);
  } finally {
    compiler.close();
  }
});

test("stands the arrows apart on a quiver's bottom", () =>
  readObjects({ quiver: AutoMovieArchetypeHolster.part({ kind: "quiver" }) }, ({ site }) => {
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
    {
      box: AutoMovieArchetypeHolster.part({ kind: "pouch" }),
      half: AutoMovieArchetypeHolster.part({ kind: "pouch", slots: 10 }),
      odd: AutoMovieArchetypeHolster.part({ kind: "pouch", slots: 7 }),
    },
    ({ site, sites, weigh }) => {
      const floor: number = (5.8 - 2.7) * INCH;
      const [near, far] = [(0.8 - 1.35 / 4) * INCH, (0.8 + 1.35 / 4) * INCH] as const;
      // The first tin is 2 in long for three rows of two, the second 1.35 in for two.
      assertTriple(site("box", "slot1").at, [near, floor, (-3.35 + 1 / 3) * INCH], "slot1");
      assertTriple(site("box", "slot2").at, [far, floor, (-3.35 + 1 / 3) * INCH], "slot2");
      assertTriple(site("box", "slot7").at, [near, floor, (-1.35 + 1.35 / 4) * INCH], "slot7");
      assertTriple(site("odd", "slot7").at, [near, floor, (-1.35 + 1.35 / 4) * INCH], "odd row");
      assert.deepEqual(sites("odd").filter((id) => id.startsWith("slot")).sort(), [
        "slot1", "slot2", "slot3", "slot4", "slot5", "slot6", "slot7",
      ]);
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
      stated: AutoMovieArchetypeHolster.part({ kind: "quiver", diameter: 0.1, kg: 0.7 }),
      own: AutoMovieArchetypeHolster.part({ kind: "quiver", length: 0.5 }),
      longer: AutoMovieArchetypeHolster.part({ kind: "quiver", length: 0.6 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.7) <= 1e-9);
      const more: number =
        MATTER_DENSITIES.leather * Math.PI * (0.045 * 0.045 - 0.042 * 0.042) * 0.1;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));

test("the model and part fill the same columns when one tin ends partway through the order", () => {
  const original = AutoMovieArchetypeHolster.BOX_BUILD.tins;
  const build = {
    tins: {
      ...original,
      tins: original.tins.map((tin, index) => ({ ...tin, rows: index === 0 ? 1 : 2 })),
    },
  };
  const model = prepareArchetype(AutoMovieArchetypeHolster.create({
    ...COSTUME_INPUTS.pouch, kind: "pouch", slots: 5, build,
  }, 3));
  assert.deepEqual(model.model.affordances.map(({ id }) => id).filter((id) => id.startsWith("slot")).sort(),
    ["slot1", "slot2", "slot3", "slot4", "slot5"]);
  readObjects({ box: AutoMovieArchetypeHolster.part({ kind: "pouch", slots: 5, build, thickness: model.model.dimensions.thickness! }) }, ({ site }) => {
    for (const slot of ["slot1", "slot2", "slot3", "slot4", "slot5"] as const) {
      const measured = model.site(slot);
      const [x, , z] = site("box", slot).at;
      assertNear(measured.x, x, `${slot} column`);
      assertNear(measured.z, z, `${slot} row`);
    }
  });
});
