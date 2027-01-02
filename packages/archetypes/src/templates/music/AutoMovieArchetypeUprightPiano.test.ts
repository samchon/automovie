import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** An octave of 165 mm has seven white keys. */
const STEP: number = 0.165 / 7;

/** Front of the case, behind the keys. */
const CASE: number = 0.46;

/** Polypropylene density of the plastic keys, kilograms per cubic metre. */
const PLASTIC: number = 925;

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
  assert.deepEqual(Object.keys(piano.controls ?? {}).filter((name) => /^key\d+$/.test(name)), []);
  refusePart(piano, /keys/);
});

test("KeyField varies gap, thickness and octave independently on either side of a black key", () => {
  for (const [octave, gap, white] of [
    [0.168, 0.001, 0.02], [0.168, 0.002, 0.02], [0.168, 0.001, 0.018], [0.175, 0.001, 0.02],
  ] as const) {
    const setup = {
      build: { keys: 3, pedals: 1 } as const, keyHeight: 0.71, blackWidth: 0.013, octave, gap, white,
    };
    const piano = AutoMovieArchetypeUprightPiano.part({ ...setup, kg: 228 });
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
    assert.deepEqual(shapes.map(({ each }) => Object.keys(each?.uses ?? {})[0]), [
      "whiteKeyWhole{key}", "whiteKeyLeft{key}", "whiteKeyRight{key}", "whiteKeyBoth{key}", "blackKey{key}",
    ]);
    for (const { each } of shapes) {
      const id = Object.keys(each?.uses ?? {})[0]!;
      assert.deepEqual(each?.relationThings, { 0: [id], 1: [id] });
      assert.deepEqual(each?.relationFrom, { 0: [id] });
    }
    readObjects({ piano }, ({ compiler }) => {
      const product = readPartProducts(compiler, portSites(piano));
      assert.deepEqual(product.errors, []);
      const halfStep = octave / 14;
      const width = 2 * halfStep - gap;
      const shoulder = 0.095 + gap;
      const keyIds = Object.keys(product.solids ?? {}).filter((id) => /whiteKey|blackKey/.test(id)).sort();
      assert.equal(keyIds.filter((id) => /whiteKeyRight1/.test(id)).length > 0, true);
      assert.equal(keyIds.filter((id) => /blackKey2/.test(id)).length > 0, true);
      assert.equal(keyIds.filter((id) => /whiteKeyLeft3/.test(id)).length > 0, true);
      const named = (token: string): readonly string[] => {
        const ids = keyIds.filter((entry) => entry.includes(token));
        assert.ok(ids.length > 0, token);
        return ids;
      };
      const reader = requireArchetypeFixture(compiler.model.prepare(
        { target: "part-model", id: "thing" },
        { tables: ["extent"], sites: [] },
      ));
      const key1Joint = product.joints?.find(({ id }) => id.includes("whiteKeyRight1"))?.id;
      assert.ok(key1Joint, "key1 joint");
      for (const [token, centre] of [["whiteKeyRight1", -halfStep], ["whiteKeyLeft3", halfStep]] as const) {
        const names = named(token);
        const x = archetypeExtent(reader, "x", names);
        const y = archetypeExtent(reader, "y", names);
        const z = archetypeExtent(reader, "z", names);
        assertTriple([x.size, y.size, z.size], [width, white, 0.15], token);
        assert.ok(Math.abs((x.low + x.high) / 2 - centre) < 1e-9, token);
        const pressed = archetypeExtent(reader, "y", names, { [key1Joint]: [0.01] });
        assert.ok(Math.abs(pressed.high - (centre < 0 ? 0.70 : 0.71)) < 1e-9, token);
      }
      reader.close();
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
    });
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
    octave: 0.168,
    gap: 0.001,
    dip: 0.01,
    white: 0.02,
    keyLength: 0.15,
    blackLength: 0.099,
    blackWidth: 0.014,
    blackRise: 0.012,
  };
  const piano = AutoMovieArchetypeUprightPiano.part({
    ...sizes,
    build: { keys: 88, lowest: 21, pedals: 1 },
  });
  readObjects({ piano }, ({ compiler }) => {
    const product = readPartProducts(compiler, portSites(piano));
    assert.deepEqual(product.errors, []);
    const ids = Object.keys(product.solids ?? {});
    // A front run of 23 by 50 mm, and a tail of 100 mm that loses 7.5 mm on each cut side.
    const step: number = 0.168 / 7;
    const full: number = step - 0.001;
    const front: number = 0.023 * 0.05;
    const kg = (area: number, height: number = 0.02): number => PLASTIC * area * height;
    for (const [token, key, area, height, moment] of [
      ["whiteKeyWhole88", "key88", full * 0.15, 0.02, 0],
      ["whiteKeyLeft3", "key3", front + (full - 0.0075) * 0.1, 0.02, (full - 0.0075) * 0.1 * 0.00375],
      ["whiteKeyRight1", "key1", front + (full - 0.0075) * 0.1, 0.02, -(full - 0.0075) * 0.1 * 0.00375],
      ["whiteKeyBoth6", "key6", front + (full - 0.015) * 0.1, 0.02, 0],
      ["blackKey2", "key2", 0.014 * 0.099, 0.032, 0],
    ] as const) {
      const owned = ids.filter((entry) => entry === token || entry.startsWith(`${token}:`) || entry.includes(`:${token}:`));
      assert.ok(owned.length > 0, token);
      const boxes = owned.flatMap((id) => (product.solids?.[id] ?? []).filter((solid) => solid.kind === "box"));
      const volume = boxes.reduce((sum, { halfExtents: h }) => sum + 8 * h.x * h.y * h.z, 0);
      assert.ok(Math.abs(volume - area * height) <= 1e-9, `${token}: ${volume}`);
      const mass = owned.reduce((sum, id) => sum + (product.masses?.[id] ?? 0), 0);
      assert.ok(mass > 0, `${token}: ${mass} kg`);
      const centre = boxes.reduce(
        (sum, solid) => sum + 8 * solid.halfExtents.x * solid.halfExtents.y * solid.halfExtents.z * solid.transform.position.x,
        0,
      ) / volume;
      assert.ok(Math.abs(centre - product.ports![`site:${key}`]!.xyz[0] - moment / area) <= 1e-9, `${token}: ${centre}`);
      assert.ok(Math.abs(kg(area, height) - PLASTIC * volume) <= 1e-9, token);
    }
  });
});
