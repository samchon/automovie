import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { listPublicNames } from "../../internal/test/part-changes/listPublicNames";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";

const INCH = 0.0254;
const POUND = 0.45359237;
const DEGREE = Math.PI / 180;

/** What every kind has. */
const PLACES = ["butt", "foreEnd", "frontSight", "grip", "mouth", "sight", "trigger", "triggerFace"] as const;

/** A musket without the place ahead of its muzzle from which a bayonet comes. */
function musketAlone(): IAutoMoviePartAssembly {
  const musket: IAutoMoviePartAssembly = AutoMovieArchetypeLongGun.part({ kind: "musket" });
  const { bayonetEntry: _ahead, ...sites } = musket.sites!;
  return { ...musket, sites };
}

// Colt's sheet, the shotgun's and the lever action's published guns, Museums Victoria ST 21813, TM
// 9-1270 and War Department 1943. Each grip ends 13 cm under the barrel's line.
test.each([
  ["r0977hb", AutoMovieArchetypeLongGun.part(), 3.13, 30.5 * INCH, { stock: { stockRelease: 1 } }],
  ["r0979", AutoMovieArchetypeLongGun.part({ model: "r0979" }), 2.95, 30.5 * INCH, { stock: { stockRelease: 1 } }],
  ["shotgun", AutoMovieArchetypeLongGun.part({ kind: "shotgun" }), 3.18, 39.5 * INCH, {}],
  ["shortLand", musketAlone(), 4.54, 1.473, {}],
  ["kar98k", AutoMovieArchetypeLongGun.part({ kind: "rifle" }), 9 * POUND, 43.5 * INCH, { boltSlide: { bolt: 70 } }],
  [
    "m1903",
    AutoMovieArchetypeLongGun.part({ kind: "rifle", model: "m1903" }),
    8.69 * POUND,
    43.46 * INCH,
    { boltSlide: { bolt: 70 } },
  ],
  ["leverAction", AutoMovieArchetypeLongGun.part({ kind: "leverAction" }), 7.5 * POUND, 38.625 * INCH, {}],
] as const)("lays the long gun %s at its record's length and mass", (_, part, kg, length, after) =>
  assertObjectPart(part, { kg, size: [undefined, undefined, length], foot: -0.13, after }),
);

test("gives each long gun every place and control of its create", () => {
  const cases = [
    ["carbine", ["action", "chamber", "ejection", "stock"], ["action", "stock", "stockRelease", "trigger"]],
    ["shotgun", ["action", "chamber", "ejection", "pump"], ["action", "pump", "trigger"]],
    [
      "musket",
      ["bayonet", "bayonetEntry", "cock", "frizzen", "pan", "pipe", "ramrod", "spur"],
      ["cock", "frizzen", "ramrod", "trigger"],
    ],
    ["rifle", ["bolt", "boltSlide", "chamber", "magazine"], ["bolt", "boltSlide", "trigger"]],
    [
      "leverAction",
      ["action", "chamber", "ejection", "hammer", "lever"],
      ["action", "hammer", "lever", "trigger"],
    ],
  ] as const;
  for (const [kind, sites, controls] of cases) {
    const part = AutoMovieArchetypeLongGun.part({ kind });
    readObjects({ gun: part }, (fixture) =>
      assert.deepEqual([...fixture.sites("gun")].sort(), [...PLACES, ...sites].sort(), kind),
    );
    assert.deepEqual([...listPublicNames(part, "controls")].sort(), controls, kind);
  }
});

test("aims a long gun along its sights over the breech and the muzzle", () =>
  readObjects(
    { carbine: AutoMovieArchetypeLongGun.part(), musket: AutoMovieArchetypeLongGun.part({ kind: "musket" }) },
    ({ site }) => {
      assertTriple(site("carbine", "sight").at, [0, 0.06604, 16 * INCH], "carbine's rear");
      assertTriple(site("carbine", "frontSight").at, [0, 0.06604, 30.5 * INCH], "carbine's front");
      assertTriple(site("carbine", "mouth").at, [0, 0, 30.5 * INCH], "carbine's muzzle");
      assertTriple(site("carbine", "trigger").at, [0, -0.05, 0.28], "length of pull");
      // A musket has no sight but the stud of its bayonet, 3 cm behind the muzzle.
      assertTriple(site("musket", "sight").at, [0, 0.016, 1.473 - 1.068], "musket's rear");
      assertTriple(site("musket", "frontSight").at, [0, 0.016, 1.443], "musket's stud");
      assertTriple(site("musket", "bayonetEntry").at, [0, 0, 1.473 + 0.12], "ahead of the muzzle");
    },
  ));

test("carries a carbine's butt on its stock and draws a shotgun's block by its pump", () =>
  readObjects(
    { carbine: AutoMovieArchetypeLongGun.part(), shotgun: AutoMovieArchetypeLongGun.part({ kind: "shotgun" }) },
    ({ site }) => {
      const travel: number = (33.75 - 30.5) * INCH;
      const out = { stockRelease: 1, stock: travel };
      assertTriple(site("carbine", "butt", out).at, [0, -0.035, -travel], "butt");
      assertTriple(site("carbine", "trigger", out).at, [0, -0.05, 0.28], "trigger stays");
      const breech: number = (39.5 - 18.5) * INCH;
      assertTriple(site("shotgun", "action").at, [-0.0105, 0, breech - 0.035], "closed");
      assertTriple(site("shotgun", "action", { pump: 0.09 }).at, [-0.0105, 0, breech - 0.105], "open");
      const hold: number = site("shotgun", "foreEnd").at[2];
      assertTriple(site("shotgun", "foreEnd", { pump: 0.09 }).at, [0, 0, hold - 0.09], "fore-end");
      assertTriple(site("shotgun", "chamber", { pump: 0.09 }).at, [0, 0, breech], "barrel stays");
    },
  ));

test("draws a rifle's bolt with its handle all the way up and in no other place", () =>
  readObjects({ rifle: AutoMovieArchetypeLongGun.part({ kind: "rifle" }) }, ({ compiler, site }) => {
    // The bolt is 12 cm long behind the barrel, and its handle stands 2 cm ahead of its tail.
    const root: number = (43.5 - 23.4) * INCH - 0.12 + 0.02;
    const held: number = 0.06 - 0.25 * (0.06 - 0.009);
    assertTriple(site("rifle", "boltSlide").at, [-held, 0, root], "home");
    const up = [-held * Math.cos(70 * DEGREE), held * Math.sin(70 * DEGREE)] as const;
    assertTriple(site("rifle", "boltSlide", { bolt: 70 }).at, [...up, root], "lifted");
    assertTriple(
      site("rifle", "boltSlide", { bolt: 70, boltSlide: 0.09 }).at,
      [...up, root - 0.09],
      "drawn",
    );
    const reader = compiler.parts.prepare("rifle", { ports: [], controls: ["bolt", "boltSlide"] });
    assert.ok(reader.success);
    const home = { bolt: 0, boltSlide: 0 };
    const lifted = { bolt: 70, boltSlide: 0 };
    const drawn = { bolt: 70, boltSlide: 0.05 };
    for (const [to, from, free] of [
      [lifted, home, true],
      [drawn, lifted, true],
      [lifted, drawn, true],
      [home, lifted, true],
      // Its lugs keep it from coming back, and the raceway its handle from going down.
      [{ bolt: 0, boltSlide: 0.05 }, home, false],
      [{ bolt: 35, boltSlide: 0.05 }, home, false],
      [{ bolt: 35, boltSlide: 0.05 }, drawn, false],
    ] as const)
      assert.equal(reader.value.pose(to, from).success, free, JSON.stringify([from, to]));
    reader.value.close();
  }));

test("lays a lever action's hammer back by its lever and leaves it cocked", () =>
  readObjects({ gun: AutoMovieArchetypeLongGun.part({ kind: "leverAction" }) }, ({ site }) => {
    const breech: number = (38.625 - 20.25) * INCH;
    const foot: number = breech - 0.06;
    const [sine, cosine] = [Math.sin(40 * DEGREE), Math.cos(40 * DEGREE)];
    const cocked = [0, 0.02 + 0.03 * cosine + 0.01 * sine, foot + 0.01 * cosine - 0.03 * sine] as const;
    assertTriple(site("gun", "hammer").at, [0, 0.05, foot + 0.01], "fired");
    assertTriple(site("gun", "hammer", { lever: 60 }).at, cocked, "lever open");
    assertTriple(site("gun", "hammer", { lever: 0, hammer: 40 }).at, cocked, "lever closed again");
    assertTriple(site("gun", "action", { lever: 60 }).at, [-0.0105, 0, breech - 0.105], "block");
    assert.ok(site("gun", "lever", { lever: 60 }).at[1] < site("gun", "lever").at[1]);
  }));

test("keeps the pan fixed while the cock and frizzen turn and holds full cock until release", () => {
  const gun = AutoMovieArchetypeLongGun.part({ kind: "musket" });
  const rest = { cock: 0, trigger: 0 };
  const drawn = { cock: 50, trigger: 0 };
  readObjects({ gun }, ({ site }) => {
    const open = { cock: 50, frizzen: 60 };
    const pan = [-0.03, 0.015, 1.473 - 1.068 + 0.015] as const;
    assertTriple(site("gun", "pan").at, pan, "beside the breech");
    assertTriple(site("gun", "pan", open).at, pan, "pan stays");
    assert.ok(site("gun", "spur", drawn).at[2] < site("gun", "spur").at[2]);
    assert.ok(site("gun", "frizzen", open).at[2] > site("gun", "frizzen").at[2]);
  });
  readPart(gun, ({ refuses }) => refuses({ cock: 51 }, { frizzen: 61 }, { trigger: 0.007 }));
  assertPartPlay(gun, [rest, drawn, rest], "cockSear");
  assertPartPlay(gun, [rest, drawn, { ...drawn, trigger: 0.006 }, { ...rest, trigger: 0.006 }]);
});

test("locates the supporting hand along a drawn barrel at the rearmost pipe", () => {
  const musket = AutoMovieArchetypeLongGun.part({
    kind: "musket", length: 1.5, barrel: { dimension: "barrel" },
    lock: { rod: { pipe: 0.04, pipes: 4 } },
  });
  for (const [barrel, hold] of [[1, 0.74], [1.2, 0.59]] as const)
    readPart(AutoMovieArchetypePart.use(portSites(musket), {
      draw: { family: "musket", units: { barrel: "m" }, fixed: { barrel } },
    }), (part) => assert.ok(Math.abs(part.port("site:foreEnd").at[2] - hold) < 1e-9));
});

test("fits a rib only in the space between the barrel and its ramrod pipes", () => {
  const musket = (below: number, pipes = 4) => AutoMovieArchetypeLongGun.part({
    kind: "musket",
    build: { barrelRadius: 0.015625 },
    lock: { rod: { band: 0.0078125, below, pipes } },
  });
  const clear = musket(0.02734375);
  readObjects({ clear, touching: musket(0.0234375), overlap: musket(0.022) }, ({ compiler }) => {
    for (const name of ["clear", "touching", "overlap"]) {
      const scene = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: name }, { type: "scene" },
      ));
      assert.equal(scene.parts.some(({ id }) => id.includes("pipe-rib")), name === "clear", name);
    }
  });
  readPartPieces(clear, (extent) => {
    const rib = extent("pipe-rib");
    assert.ok(Math.abs(rib.y.low + 0.01953125) <= 1e-9);
    assert.ok(Math.abs(rib.y.high + 0.015625) <= 1e-9);
  });
  refusePart(musket(0.02734375, 2.5), /pipes|integer/i);
});

test("draws a musket's ramrod until its tail leaves the front pipe", () =>
  readObjects({ gun: AutoMovieArchetypeLongGun.part({ kind: "musket" }) }, ({ site }) => {
    // The rod is as long as the barrel, and a hand takes the 9 cm ahead of the front pipe.
    const [x, y, z] = site("gun", "ramrod", { ramrod: 1.068 - 0.09 }).at;
    assertTriple([x, y, z + 0.045 - 1.068], site("gun", "pipe").at, "tail");
  }));

test("weighs a changed long gun by its matter and a stated one as stated", () =>
  readObjects(
    {
      stated: AutoMovieArchetypeLongGun.part({ kind: "rifle", length: 1, kg: 3.5 }),
      own: AutoMovieArchetypeLongGun.part({ kind: "rifle", build: { foreEndLength: 0.2 } }),
      longer: AutoMovieArchetypeLongGun.part({ kind: "rifle", build: { foreEndLength: 0.25 } }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 3.5) <= 1e-9);
      const more: number = MATTER_DENSITIES.wood * Math.PI * (0.025 * 0.025 - 0.011 * 0.011) * 0.05;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
