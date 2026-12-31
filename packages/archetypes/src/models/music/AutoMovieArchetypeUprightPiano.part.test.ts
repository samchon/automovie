import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart, AutoMovieArchetypeUprightPiano } from "../../index";
import { pianoKeyPart } from "../../internal/keyboard-mechanisms/pianoKeyPart";
import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";

/** An octave of 165 mm has seven white keys. */
const STEP: number = 0.165 / 7;

/** Front of the case, behind the keys. */
const CASE: number = 0.46;

test("the upright case sets the width and the free edge of its top lid", () => {
  const build = { keys: 4, pedals: 1 } as const;
  readObjects({
    base: AutoMovieArchetypeUprightPiano.part({ build }),
    wide: AutoMovieArchetypeUprightPiano.part({ build, width: 1.6 }),
    tall: AutoMovieArchetypeUprightPiano.part({ build, height: 1.3 }),
    deep: AutoMovieArchetypeUprightPiano.part({ build, depth: 0.66 }),
    thick: AutoMovieArchetypeUprightPiano.part({ build: { ...build, panel: 0.024 } }),
  }, ({ extent, site }) => {
    for (const id of ["base", "wide", "tall", "deep", "thick"]) {
      const { min, max } = extent(id);
      assert.ok(Math.abs(max.x - min.x - (id === "wide" ? 1.6 : 1.53)) <= 1e-9, id);
      const y = id === "tall" ? 1.29 : id === "thick" ? 1.198 : 1.2;
      assertTriple(site(id, "topLidGrip").at, [0, y, id === "deep" ? 0.51 : 0.46], id);
    }
  });
});

test("reports a fractional keyboard without building a shorter run of keys", () => {
  const piano = AutoMovieArchetypeUprightPiano.part({ build: { keys: 3.5 } });
  const errors: unknown[] = [];
  const expanded = AutoMovieGeometryModel.expandPartGroups(piano, ({ kind, segments, value }) =>
    errors.push([kind, segments.at(-1), value]));
  assert.deepEqual(errors, [["range", "keys", 3.5]]);
  assert.deepEqual(Object.keys(expanded.controls ?? {}).filter((name) => /^key\d+$/.test(name)), []);
  refusePart(piano, /keys/);
});

test("KeyField varies gap, thickness and octave independently on either side of a black key", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [octave, gap, white] of [
      [0.168, 0.001, 0.02], [0.168, 0.002, 0.02], [0.168, 0.001, 0.018], [0.175, 0.001, 0.02],
    ] as const) {
      const setup = {
        build: { keys: 3, pedals: 1 } as const, keyHeight: 0.71, blackWidth: 0.013, octave, gap, white,
      };
      const piano = AutoMovieArchetypeUprightPiano.part({ ...setup, kg: 228 });
      const product = readPartProducts(compiler, portSites(piano));
      assert.deepEqual(product.errors, []);
      const halfStep = octave / 14;
      const width = 2 * halfStep - gap;
      const shoulder = 0.095 + gap;
      const notes = piano.groups?.find(({ index }) => index === "key");
      assert.ok(notes);
      assert.equal(notes.count.value, 3);
      assert.equal(notes.first, 1);
      assert.deepEqual(piano.relations?.slice(0, 2), [
        { type: "apart", things: [], from: [] },
        { type: "apart", things: [], from: ["keyBed"] },
      ]);
      const shapes = notes.each?.groups;
      assert.ok(shapes);
      const expectedIds = [
        "whiteKeyWhole{key}", "whiteKeyLeft{key}", "whiteKeyRight{key}", "whiteKeyBoth{key}", "blackKey{key}",
      ];
      assert.deepEqual(shapes.map(({ each }) => Object.keys(each?.uses ?? {})[0]), expectedIds);
      for (const [index, { each }] of shapes.entries()) {
        const id = expectedIds[index]!;
        assert.deepEqual(each?.relationThings, { 0: [id], 1: [id] });
        assert.deepEqual(each?.relationFrom, { 0: [id] });
      }
      const fixture = openPartFixture({ piano: AutoMovieArchetypePart.use(piano) });
      try {
        const publication = requireArchetypeFixture(
          fixture.compiler.model.compile({ target: "part-model", id: "piano" }),
        );
        const keyPattern = /(?:^|[^A-Za-z0-9])((?:whiteKey(?:Whole|Left|Right|Both)|blackKey)\d+)(?:$|[^A-Za-z0-9])/;
        const keyNames = [...new Set(publication.model.parts
          .map(({ id }) => keyPattern.exec(id)?.[1])
          .filter((name): name is string => name !== undefined))].sort();
        assert.deepEqual(keyNames, ["blackKey2", "whiteKeyLeft3", "whiteKeyRight1"]);
        const reader = requireArchetypeFixture(fixture.compiler.model.prepare(publication, {
          tables: ["extent"], sites: [],
        }));
        for (const [name, centre] of [["whiteKeyRight1", -halfStep], ["whiteKeyLeft3", halfStep]] as const) {
          const matching = publication.model.parts
            .filter(({ id }) => keyPattern.exec(id)?.[1] === name)
            .map(({ id }) => id);
          assert.ok(matching.length > 0, name);
          const x = archetypeExtent(reader, "x", matching);
          const y = archetypeExtent(reader, "y", matching);
          const z = archetypeExtent(reader, "z", matching);
          assertTriple([x.size, y.size, z.size], [width, white, 0.15], name);
          assert.ok(Math.abs((x.low + x.high) / 2 - centre) < 1e-9, name);
          const pressed = archetypeExtent(reader, "y", matching, { key1: [0.01] });
          assert.ok(Math.abs(pressed.high - (centre < 0 ? 0.70 : 0.71)) < 1e-9, name);
        }
      } finally {
        fixture.close();
      }
      const boxes = Object.values(product.solids!).flat().filter((solid) => solid.kind === "box");
      const count = (x: number, y: number, z: number) => boxes.filter(({ halfExtents: h }) =>
        Math.abs(2 * h.x - x) < 1e-9 && Math.abs(2 * h.y - y) < 1e-9 && Math.abs(2 * h.z - z) < 1e-9,
      ).length;
      assert.equal(count(width, white, 0.15 - shoulder), 2, "fronts");
      assert.equal(count(width - (0.013 + gap) / 2, white, shoulder), 2, "tails");
      assert.equal(count(0.013, white + 0.0127, 0.095), 1, "black key");
      assertTriple(product.ports!["site:key1"]!.xyz, [-halfStep, 0.71, 0.5825], "A0");
      assertTriple(product.ports!["site:key2"]!.xyz, [0, 0.7227, 0.5075], "A sharp");
      assertTriple(product.ports!["site:key3"]!.xyz, [halfStep, 0.71, 0.5825], "B0");
      for (const id of ["key1", "key2", "key3"]) {
        const site = product.sites!.find((entry) => entry.id === id);
        assert.ok(site?.surface?.type === "patch", id);
        const { outline } = site.surface;
        assert.equal(outline.length, 4);
        const black = id === "key2";
        const back = CASE + (black ? 0 : shoulder);
        const front = CASE + (black ? 0.095 : 0.15 - gap);
        const z = product.ports!["site:" + id]!.xyz[2];
        for (const corner of outline) {
          assert.ok(Math.abs(Math.abs(corner.x) * 2 - (black ? 0.013 : width)) < 1e-9);
          assert.ok(Math.abs(z + corner.z - (corner.z < 0 ? back : front)) < 1e-9, id);
        }
      }
    }
  } finally {
    compiler.close();
  }
});

test("KeyField keeps the staged piano contacts independent of the pedal through release", () => {
  const { mass, pedal, ...sizes } = AutoMovieArchetypeUprightPiano.REFERENCE;
  const piano = AutoMovieArchetypeUprightPiano.part({ ...sizes, keyHeight: 0.711, kg: mass, pedal: { ...pedal, travel: 7.25 } });
  readObjects({ piano }, ({ site }) => {
    for (const key42 of [0, 0.005, 0.01, 0]) {
      const state = { key42, damperPedalHinge: key42 === 0 ? 0 : 7.25 };
      for (const [key, x] of [[40, -2.5], [41, -2], [42, -1.5], [43, -1], [44, -0.5]] as const) {
        const black = key === 41 || key === 43;
        assertTriple(site("piano", "key" + key, state).at, [
          x * STEP, (black ? 0.7237 : 0.711) - (key === 42 ? key42 : 0), black ? 0.5075 : 0.5825,
        ], "key" + key);
      }
      const y = site("piano", "damperPedal", state).at[1];
      assert.ok(key42 === 0 ? Math.abs(y - 0.067) < 1e-9 : y < 0.056);
    }
  });
});

test("moves both lids and all three pedals of an upright piano to their stops", () =>
  // The pedals reach 2.5 mm in front of the keyboard.
  assertObjectPart(AutoMovieArchetypeUprightPiano.part({ build: { keys: 4, pedals: 3 }, kg: 200 }), {
    kg: 200,
    size: [1.53, 1.21, 0.6125],
  }));

test("depresses a bass key and the damper pedal and leaves the next keys", () =>
  readObjects({ piano: AutoMovieArchetypeUprightPiano.part() }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("piano").mass - 228) <= 1e-6);
    const played = { key1: 0.01, damperPedalHinge: AutoMovieArchetypeUprightPiano.REFERENCE.pedal.travel };
    // A0 is the first of 52 white keys and C8 the last. A finger meets them before the black ones.
    const a0 = [-25.5 * STEP, 0.7112, CASE + 0.1225] as const;
    assertTriple(site("piano", "key1").at, a0, "A0 at rest");
    assertTriple(site("piano", "key1", played).at, [a0[0], 0.7012, a0[2]], "A0 pressed");
    assertTriple(site("piano", "key88", played).at, [25.5 * STEP, 0.7112, a0[2]], "C8");
    assertTriple(site("piano", "key3", played).at, [-24.5 * STEP, 0.7112, a0[2]], "B0");
    // The black key between them stands 12.7 mm higher and is 95 mm long.
    assertTriple(
      site("piano", "key2", played).at,
      [-25 * STEP, 0.7239, CASE + 0.0475],
      "A sharp 0",
    );
    // The travel is that of 12 mm at the middle of the plate.
    const pedal = site("piano", "damperPedal", played);
    assert.ok(Math.abs(pedal.at[1] - 0.055) <= 1e-6, `${pedal.at[1]}`);
    assertTriple(site("piano", "softPedal", played).at, [-0.09, 0.067, CASE + 0.095], "soft pedal");
  }));

test("folds the fallboard over the keys and the lid open to the wall", () =>
  readObjects({ piano: AutoMovieArchetypeUprightPiano.part({ build: { keys: 4 } }) }, ({ site }) => {
    assertTriple(site("piano", "lidGrip").at, [0, 0.8889, CASE + 0.0075], "fallboard open");
    const shut = site("piano", "lidGrip", { lid: 90 });
    assertTriple(shut.at, [0, 0.7314, CASE + 0.15], "fallboard over the keys");
    assertTriple(shut.out, [0, 0, 1], "its free edge looks to the player");
    assertTriple(site("piano", "topLidGrip", { topLid: 90 }).at, [0, 1.67, 0.01], "lid open");
    assertTriple(site("piano", "topLidGrip", { lid: 90 }).at, [0, 1.2, CASE], "lid stays shut");
  }));

test("cuts a white key only on the side of its black neighbour", () => {
  const sizes = {
    step: 0.024,
    gap: 0.001,
    dip: 0.01,
    white: 0.02,
    keyLength: 0.15,
    blackLength: 0.099,
    blackWidth: 0.014,
    blackRise: 0.012,
  };
  const key = (left: boolean, right: boolean) => pianoKeyPart(sizes, { left, right });
  readObjects(
    {
      whole: key(false, false),
      left: key(true, false),
      right: key(false, true),
      both: key(true, true),
      black: pianoKeyPart(sizes, null),
    },
    ({ weigh }) => {
      // A front run of 23 by 50 mm, and a tail of 100 mm that loses 7.5 mm on each cut side.
      const front: number = 0.023 * 0.05;
      const kg = (area: number, height: number = 0.02): number =>
        MATTER_DENSITIES.plastic * area * height;
      for (const [id, area, height, moment] of [
        ["whole", 0.023 * 0.15, 0.02, 0],
        ["left", front + 0.0155 * 0.1, 0.02, 0.0155 * 0.1 * 0.00375],
        ["right", front + 0.0155 * 0.1, 0.02, -0.0155 * 0.1 * 0.00375],
        ["both", front + 0.008 * 0.1, 0.02, 0],
        ["black", 0.014 * 0.099, 0.032, 0],
      ] as const) {
        const { mass, centre } = weigh(id);
        assert.ok(Math.abs(mass - kg(area, height)) <= 1e-9, `${id}: ${mass} kg`);
        assert.ok(Math.abs(centre[0] - moment / area) <= 1e-9, `${id}: ${centre[0]}`);
      }
    },
  );
});
