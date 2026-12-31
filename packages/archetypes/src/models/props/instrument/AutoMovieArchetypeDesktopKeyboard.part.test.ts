import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../../internal/object-parts/MATTER_DENSITIES";
import { declareObjectPart } from "../../../internal/object-parts/declareObjectPart";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { portSites } from "../../../internal/test/parts/portSites";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";

/** Middle of the main block behind the typing edge, a margin of 10 mm and 2.5 key pitches, metres. */
const ROW: number = 0.05745 - 0.01 - 2.5 * 0.01905;

test("presses one key of a desktop keyboard beside its neighbours", () =>
  readObjects({ keyboard: AutoMovieArchetypeDesktopKeyboard.part() }, ({ extent, site, weigh }) => {
    // Apple's specification 112037.
    const { min, max } = extent("keyboard");
    assertTriple(
      [max.x - min.x, max.y - min.y, max.z - min.z],
      [0.4187, 0.0109, 0.1149],
      "size",
    );
    assert.ok(Math.abs(weigh("keyboard").mass - 0.39) <= 1e-9);
    // Caps Lock of 1.75 pitches and half of the key stand left of the middle of A, of 15.
    const a = [-5.25 * 0.01905, 0.0109, ROW] as const;
    const stroke: number = 0.2 * 0.0109;
    assertTriple(site("keyboard", "a").at, a, "A at rest");
    assertTriple(
      site("keyboard", "a", { aPress: stroke }).at,
      [a[0], a[1] - stroke, a[2]],
      "A pressed",
    );
    for (const [name, x, row] of [["s", -4.25, 0], ["q", -5.5, -1], [" ", -0.625, 2]] as const)
      assertTriple(
        site("keyboard", name, { aPress: stroke }).at,
        [x * 0.01905, 0.0109, ROW + row * 0.01905],
        `${name} stays`,
      );
  }));

test("closes the board of a full-size keyboard round every block of keys", () => {
  const [width, depth, height] = [0.45, 0.14, 0.02] as const;
  const blocks = Object.values(AutoMovieArchetypeDesktopKeyboard.BLOCKS).flat();
  readObjects({ keyboard: AutoMovieArchetypeDesktopKeyboard.part({ width, depth, height, blocks }) }, ({ site, weigh }) => {
    // The blocks cover 75, 13, 3, 6, 4 and 20 square pitches of the board.
    const pitch: number = 0.01905 * 0.01905;
    const caps: number = blocks
      .flatMap(({ rows }) => rows)
      .flatMap(({ depth: deep = 1, keys }) => keys.map((key) => (key[1] - 0.12) * (deep - 0.12)))
      .reduce((total, area) => total + area, 0);
    // The floor takes 0.3 of the height, the board ends 0.2 below the caps, whose bottom lies at 0.6.
    const volume: number =
      width * depth * 0.3 * height +
      (width * depth - 121 * pitch) * 0.5 * height +
      caps * pitch * 0.4 * height;
    const { mass } = weigh("keyboard");
    assert.ok(Math.abs(mass - MATTER_DENSITIES.plastic * volume) <= 1e-9, `${mass} kg`);
    // The whole field is 22.5 by 6.25 pitches, and the pad's Enter spans its last two rows.
    const z: number = 0.5 * depth - 0.01;
    assertTriple(
      site("keyboard", "numpadEnter").at,
      [10.75 * 0.01905, height, z - 0.01905],
      "Enter of the pad",
    );
  });
});

test("keeps equal keys of two keyboards apart", () => {
  const part = AutoMovieArchetypeDesktopKeyboard.part({ blocks: AutoMovieArchetypeDesktopKeyboard.BLOCKS.arrows });
  const names = (prefix: string) => ({ [`${prefix}Up`]: "arrowUp" });
  const pair = declareObjectPart({
    pieces: {},
    components: {
      near: { part, sites: names("near"), controls: { near: "arrowUpPress" } },
      far: {
        part,
        at: [0, 0, -0.3],
        sites: names("far"),
        controls: { far: "arrowUpPress" },
      },
    },
  });
  readObjects({ pair }, ({ site }) => {
    const rest = site("pair", "farUp").at;
    assertTriple(site("pair", "farUp", { near: 0.002 }).at, rest, "the far key stays");
    assertTriple(
      site("pair", "farUp", { far: 0.002 }).at,
      [rest[0], rest[1] - 0.002, rest[2]],
      "the far key goes down",
    );
    assert.ok(Math.abs(site("pair", "nearUp", { far: 0.002 }).at[1] - 0.0109) <= 1e-9);
  });
});

test("compiles desktop keyboard in both low and high detail with equal mass and sites", () => {
  const part = portSites(AutoMovieArchetypeDesktopKeyboard.part({ blocks: AutoMovieArchetypeDesktopKeyboard.BLOCKS.arrows }));
  const fixture = openPartFixture({
    low: { part, detail: "low" },
    high: { part, detail: "high" },
  });
  try {
    assert.equal(fixture.weigh("high").mass, fixture.weigh("low").mass);
    assertTriple(
      fixture.port("high", "site:arrowUp").at,
      fixture.port("low", "site:arrowUp").at,
      "arrowUp site",
    );
    const lowApp = fixture.compiler.parts.appearance("low");
    const highApp = fixture.compiler.parts.appearance("high");
    assert.ok(lowApp.success && lowApp.value !== null && highApp.success && highApp.value !== null);
    const meshes = (parts: readonly { readonly geometry: { readonly type: string } }[]): number =>
      parts.filter((entry) => entry.geometry.type === "mesh").length;
    assert.ok(
      meshes(highApp.value.parts) > meshes(lowApp.value.parts),
      "high detail beveled keys should emit mesh geometry beyond low detail primitives",
    );
  } finally {
    fixture.close();
  }
});

test("a stepped keyboard keeps its margins, character targets and independent strokes when rows move", () => {
  const rows = [
    { row: 0, keys: [["a", 2, "a"], ["semicolon", 1, ";"]] },
    { row: 1, left: 1, keys: [["enter", 2]] },
  ] as const;
  const size = { width: 0.12, depth: 0.09, height: 0.02, build: { pitch: 0.02 } };
  const blocks = [{ left: 7, rows }];
  const layout = { ...size, margin: 0.01, blocks };
  const model = prepareArchetype(AutoMovieArchetypeDesktopKeyboard.create({ ...layout, sizes: "specimen", mass: 0.4 }));
  const keys = AutoMovieArchetypeDesktopKeyboard.part(layout);
  const moved = AutoMovieArchetypeDesktopKeyboard.part({ ...size, margin: 0.015, blocks: [{ left: -2, rows: [...rows].reverse() }] });
  readObjects({ keys, moved }, ({ site, weigh, compiler }) => {
    const faces = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "keys" }, { type: "affordances" },
    ));
    for (const [key, x, z, width] of [
      ["a", -0.01, 0.005, 0.02], [";", 0.02, 0.005, 0.02], ["enter", 0.01, 0.025, 0.04],
    ] as const) {
      const at = model.site(key);
      assertTriple([at.x, at.y, at.z], [x, 0.02, z], key);
      assertTriple(site("keys", key).at, [x, 0.02, z], key);
      assertTriple(site("moved", key).at, [x, 0.02, z - 0.005], key);
      assertNear(model.affordance(key).width!, width, key);
      assertNear(faces.find(({ id }) => id === key)!.width!, width, key);
    }
    for (const aPress of [0, 0.002, 0.004]) {
      assertNear(model.site("a", { aPress: [aPress] }).y, 0.02 - aPress, "A");
      assertTriple(site("keys", "a", { aPress }).at, [-0.01, 0.02 - aPress, 0.005], "A");
      assertTriple(site("keys", ";", { aPress }).at, [0.02, 0.02, 0.005], "semicolon");
    }
    // The two rows remove five full pitches, leaving a one-pitch shoulder beside Enter.
    const floor = 0.12 * 0.09 * 0.006;
    const board = (0.12 * 0.09 - 5 * 0.02 ** 2) * 0.01;
    const caps = (2 * 0.0376 + 0.0176) * 0.0176 * 0.008;
    for (const id of ["keys", "moved"])
      assertNear(weigh(id).mass, MATTER_DENSITIES.plastic * (floor + board + caps), id);
  });
});

test("the Touch ID model changes the recorded mass while the margin moves only the keys", () => {
  const numeric = AutoMovieArchetypeDesktopKeyboard.part({ model: "numericKeypad" });
  const touch = AutoMovieArchetypeDesktopKeyboard.part({ model: "touchId" });
  const inset = AutoMovieArchetypeDesktopKeyboard.part({ model: "touchId", margin: 0.012 });
  readObjects({ numeric, touch, inset }, ({ weigh, extent, site }) => {
    assertNear(weigh("numeric").mass, 0.39, "numeric keypad");
    assertNear(weigh("touch").mass, 0.369, "Touch ID");
    assertNear(weigh("inset").mass, 0.369, "margin keeps the published mass");
    for (const id of ["numeric", "touch", "inset"]) {
      assert.deepEqual(extent(id), extent("numeric"));
      const z = id === "inset" ? ROW - 0.002 : ROW;
      assertTriple(site(id, "a").at, [-5.25 * 0.01905, 0.0109, z], id);
    }
  });
});
