import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";
import { AutoMovieArchetypeStageCarriage } from "./AutoMovieArchetypeStageCarriage";

const { INCH, POUND } = AutoMovieArchetypeUnits;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

const near = (actual: number, expected: number, what: string, within = 1e-6): void =>
  assert.ok(Math.abs(actual - expected) <= within, `${what}: ${actual}, ${expected} expected`);

// The manual's 884 lb and 900 lb, Griffiths' 56 and 13.75 hundredweight and the manual's mortars.
test.each([
  ["field gun", AutoMovieArchetypeCannon.part(), 1784 * POUND, 78.84 * INCH],
  ["naval gun", AutoMovieArchetypeCannon.part({ kind: "navalGun" }), 69.75 * 112 * POUND, undefined],
  ["siege mortar", AutoMovieArchetypeCannon.part({ kind: "mortar" }), 3682 * POUND, 40 * INCH],
  ["Coehorn", AutoMovieArchetypeCannon.part({ kind: "mortar", model: "coehorn24" }), 296 * POUND, 15 * INCH],
  ["swivel gun", AutoMovieArchetypeCannon.part({ kind: "swivelGun" }), 45, 0.12],
] as const)("stands the %s on the ground with its read mass", (name, part, kg, width) =>
  assertObjectPart(part, {
    kg,
    size: [name === "swivel gun" ? undefined : width, undefined, undefined],
    bare: ["traverse"],
  }),
);

test("gives each cannon every place and control of its create", () => {
  const field = ["axle", "leftSpin", "leftWheel", "limber", "mouth", "primer"];
  const more = ["rightSpin", "rightWheel", "screw", "trail", "vent"];
  const spins = ["foreLeftSpin", "foreRightSpin", "hindLeftSpin", "hindRightSpin"];
  const turns = ["elevation", "leftSpin", "recoil", "rightSpin", "screw", "screwRise"];
  const cases = [
    [
      "field",
      AutoMovieArchetypeCannon.part(),
      [...field, ...more, "handspike", "lanyard"],
      [...turns, "lanyard"],
    ],
    ["bare field", AutoMovieArchetypeCannon.part({ served: false }), [...field, ...more], turns],
    [
      "naval",
      AutoMovieArchetypeCannon.part({ kind: "navalGun" }),
      [...spins, "mouth", "vent"],
      [...spins, "elevation", "recoil"],
    ],
    ["mortar", AutoMovieArchetypeCannon.part({ kind: "mortar" }), ["mouth", "vent"], []],
    [
      "swivel",
      AutoMovieArchetypeCannon.part({ kind: "swivelGun" }),
      ["mouth", "tiller", "vent"],
      ["elevation", "traverse"],
    ],
  ] as const;
  for (const [name, part, sites, controls] of cases) {
    assert.deepEqual(Object.keys(part.sites!).sort(), [...sites].sort(), name);
    assert.deepEqual(Object.keys(part.controls ?? {}).sort(), [...controls].sort(), name);
  }
});

test("stands the field gun by the carriage's and the tube's tables", () =>
  readObjects({ gun: AutoMovieArchetypeCannon.part({ served: false }) }, ({ site, extent }) => {
    const axis: number = 43.1 * INCH;
    assertTriple(site("gun", "mouth").at, [0, axis, 34.41 * INCH], "muzzle");
    assertTriple(site("gun", "mouth").out, [0, 0, 1], "muzzle looks ahead");
    // The trail ends 116.6 in behind the front of the 57 in wheels.
    near(extent("gun").min.z, (28.5 - 116.6) * INCH, "trail's end");
    near(site("gun", "leftWheel").at[0] - site("gun", "rightWheel").at[0], 60 * INCH, "track");
    const vent = site("gun", "vent");
    const lean: number = radians(80);
    const back: number = (10.3 / 2 - 3.67 / 2) / Math.tan(lean);
    const enters: number = 34.41 - 57.5 + 3.67 / 4;
    assertTriple(vent.at, [0, axis + 5.15 * INCH, (enters - back) * INCH], "vent");
    assertTriple(vent.out, [0, Math.sin(lean), -Math.cos(lean)], "vent leans to the rear");
  }));

test("moves the tube's weight back by what its breech bears", () => {
  const gun = (preponderance: number) =>
    AutoMovieArchetypeCannon.part({
      kg: 1784 * POUND,
      build: { tube: { mass: 884 * POUND, preponderance: preponderance * POUND } },
    });
  readObjects({ read: AutoMovieArchetypeCannon.part(), same: gun(47), more: gun(94) }, ({ weigh }) => {
    const { centre } = weigh("read");
    assertTriple(weigh("same").centre, centre, "the read tube stated");
    // It stands between its wheels and its trail.
    assert.ok(centre[2] < 0 && centre[2] > -74.4 * INCH, `${centre[2]}`);
    // As much more at the ring, 25.09 in behind the trunnions, moves the whole by the lever.
    near(weigh("more").centre[2] - centre[2], (-25.09 * INCH * 47) / 1784, "more");
  });
});

test("lays the field gun by its screw, a tenth of an inch a turn, from stop to stop", () => {
  const gun = AutoMovieArchetypeCannon.part();
  const ring: number = 25.09 * INCH;
  const breech: number = 5.15 * INCH;
  const sunk = (degrees: number): number =>
    ring * Math.sin(radians(degrees)) - breech * (1 - Math.cos(radians(degrees)));
  readPart(gun, ({ follows }) => {
    for (const degrees of [-8, 0, 12]) {
      const turns: number = (360 * sunk(degrees)) / (INCH / 10);
      near(follows("elevation", "screw", turns), degrees, `${degrees} degrees`, 1e-4);
      near(follows("screwRise", "screw", turns), sunk(degrees), `head at ${degrees}`);
    }
    const least: number = (360 * sunk(-8)) / (INCH / 10);
    const most: number = (360 * sunk(12)) / (INCH / 10);
    assert.throws(() => follows("elevation", "screw", most + 90));
    assert.throws(() => follows("elevation", "screw", least - 90));
  });
});

test("runs the field gun back from its lanyard and rolls each wheel by itself", () =>
  readObjects({ gun: AutoMovieArchetypeCannon.part() }, ({ site }) => {
    const rest = site("gun", "mouth").at;
    const back = { recoil: 1.6 };
    assertTriple(site("gun", "mouth", back).at, [0, rest[1], rest[2] - 1.6], "run back");
    const toggle = site("gun", "lanyard").at;
    near(site("gun", "primer").at[2] - toggle[2], 144 * INCH, "twelve feet of line");
    assertTriple(site("gun", "lanyard", back).at, toggle, "the line stays");
    const pulled = site("gun", "lanyard", { lanyard: 3.4 * INCH }).at;
    near(toggle[2] - pulled[2], 3.4 * INCH, "pulled");
    const [x, top] = site("gun", "leftWheel").at;
    const rolled = site("gun", "leftWheel", { leftSpin: 90 }).at;
    assertTriple(rolled, [x, 28.5 * INCH, top - 28.5 * INCH], "rolled forward");
    assertTriple(site("gun", "rightWheel", { leftSpin: 90 }).at, [-x, top, 0], "other wheel");
  }));

test("leans the field gun toward a heavier wheel and names a mass it exceeds", () => {
  const wheel = (kg: number) =>
    AutoMovieArchetypeStageCarriage.wheel({ radius: 28.5 * INCH, boreRadius: 1.5 * INCH, width: 2.75 * INCH, kg });
  const gun = (kg: number, left: number) =>
    AutoMovieArchetypeCannon.part({ kg, leftWheel: wheel(left), rightWheel: wheel(80) });
  readObjects({ even: gun(800, 80), heavy: gun(800, 105) }, ({ weigh }) => {
    near(weigh("even").centre[0], 0, "even");
    near(weigh("heavy").mass, 800, "budget");
    near(weigh("heavy").centre[0], (25 * 30 * INCH) / 800, "leans");
  });
  refusePart(gun(500, 105), /oversubscribed|less than/);
});

test("rolls a naval gun's trucks back by its recoil and keeps the tube within its cheeks", () =>
  readObjects({ gun: AutoMovieArchetypeCannon.part({ kind: "navalGun" }) }, ({ site, port }) => {
    const run: number = 0.5;
    const rest = site("gun", "mouth").at;
    near(rest[2], 57 * INCH, "muzzle ahead of the tube's middle");
    near(rest[2] - site("gun", "mouth", { recoil: run }).at[2], run, "run back");
    for (const [spin, radius] of [["foreLeftSpin", 0.2413], ["hindRightSpin", 0.2032]] as const) {
      const still = port("gun", `joint:${spin}`, { recoil: 0 });
      const turned = port("gun", `joint:${spin}`, { recoil: run });
      const rolled: number = still.along.reduce((sum, value, k) => sum + value * turned.along[k]!, 0);
      near(rolled, Math.cos(run / radius), spin);
      near(still.at[1], radius, `${spin} on the deck`);
    }
    // The tube is as thick as its weight asks, and a cheek stands beside it.
    assert.ok(0.5 * 3 * 6.41 * INCH < 0.45 - 0.17);
    const raised = site("gun", "mouth", { elevation: 10 }).at[1];
    near(raised - rest[1], (57 + 11.4) * INCH * Math.sin(radians(10)), "ten degrees up");
  }));

test("lays a mortar at 45 degrees", () =>
  readObjects({ mortar: AutoMovieArchetypeCannon.part({ kind: "mortar" }) }, ({ site }) => {
    const half: number = 14 * INCH * Math.SQRT1_2;
    const { at, out } = site("mortar", "mouth");
    assertTriple(at, [0, (16 + 16) * INCH + half, half], "muzzle");
    assertTriple(out, [0, Math.SQRT1_2, Math.SQRT1_2], "muzzle looks up");
    assertTriple(site("mortar", "vent").out, [0, Math.SQRT1_2, -Math.SQRT1_2], "vent");
  }));

test("pans a swivel gun without a stop and tilts it by its tiller", () =>
  readObjects({ gun: AutoMovieArchetypeCannon.part({ kind: "swivelGun" }) }, ({ site }) => {
    assertTriple(site("gun", "tiller").at, [0, 0.27, -0.7], "tiller");
    assertTriple(site("gun", "tiller", { traverse: 450 }).at, [-0.7, 0.27, 0], "panned");
    const tilted = site("gun", "tiller", { elevation: 30 }).at;
    assertTriple(tilted, [0, 0.27 - 0.35, -0.7 * Math.cos(radians(30))], "muzzle up");
  }));

test("weighs a gun of other sizes by its matter and refuses one that cannot be", () => {
  readObjects(
    { short: AutoMovieArchetypeCannon.part({ length: 1.62 }), stated: AutoMovieArchetypeCannon.part({ length: 1.62, kg: 700 }) },
    ({ weigh }) => {
      // Its tube, wheels and wood stay near the read gun's.
      assert.ok(weigh("short").mass > 600 && weigh("short").mass < 900, `${weigh("short").mass}`);
      near(weigh("stated").mass, 700, "stated");
    },
  );
  // The base ring lies 60 in behind the muzzle, so no whole gun is as short as that.
  refusePart(AutoMovieArchetypeCannon.part({ length: 1.4 }), /heights must increase/);
  refusePart(AutoMovieArchetypeCannon.part({ bore: 0.3 }), /positive|inner|bore/i);
  refusePart(AutoMovieArchetypeCannon.part({ kind: "swivelGun", bore: 0 }), /no volume/);
});
