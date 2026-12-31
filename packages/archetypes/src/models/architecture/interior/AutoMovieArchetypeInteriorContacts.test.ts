import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { roundedBox } from "../../../internal/detail-forms/roundedBox";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

test("changes the key, card and keypad drawings without moving their contacts", () => {
  for (const [kind, leaf, contact] of [
    ["key", "body-blade", "tip"], ["keycard", "body-card", "tapFace"], ["accessKeypad", "body-plate", "cardZone"],
  ] as const) {
    const original = AutoMovieArchetypeAccessHardware.part({ kind });
    const custom = AutoMovieArchetypeAccessHardware.part({ kind, drawings: { [leaf]: roundedBox(0.22) } });
    const fixture = openPartFixture({
      original: { part: original, detail: "high" }, custom: { part: custom, detail: "high" },
    });
    try {
      const geometry = (id: string) => requireArchetypeFixture(fixture.compiler.parts.appearance(id))
        .parts.filter((part) => part.id.includes(leaf)).map((part) => part.geometry);
      const before = geometry("original");
      const after = geometry("custom");
      assert.ok(before.length && after.length);
      assert.notDeepEqual(before, after, leaf);
      assert.deepEqual(fixture.weigh("original"), fixture.weigh("custom"));
      assert.deepEqual(fixture.port("original", contact), fixture.port("custom", contact));
    } finally {
      fixture.close();
    }
  }
});

test("moves a step in the key blade without changing its point or the bow", () => {
  const centres = [0.25, 0.75].map((along) => {
    const blade = [
      { along: 0, across: -0.5 }, { along: 0.9, across: -0.5 }, { along: 1, across: 0 },
      { along: 0.9, across: 0.5 }, { along, across: 0.5 }, { along, across: 0 }, { along: 0, across: 0 },
    ];
    const key = AutoMovieArchetypeAccessHardware.part({
      kind: "key", bladeLength: 0.04, bladeWidth: 0.01, bowSize: 0.024,
      keyThickness: 0.003, build: { blade },
    });
    const fixture = openPartFixture({ key });
    try {
      const ref = { target: "part-model", id: "key" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const ids = scene.parts.filter(({ id }) => id.includes("blade")).map(({ id }) => id);
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      assert.ok(ids.length);
      assertNear(archetypeExtent(reader, "x", ids).high, 0.052, "point");
      assertNear(archetypeExtent(reader, "z", ids).size, 0.01, "blade width");
      assertTriple(fixture.port("key", "tip").at, [0.052, 0.0015, 0], "tip");
      assertTriple(fixture.port("key", "bowGrip").at, [0.0048, 0.003, 0], "bow");
      return fixture.weigh("key").centre;
    } finally {
      fixture.close();
    }
  });
  assert.ok(centres[1]![2] < centres[0]![2], "a longer notch removes brass from the positive side");
});

test("meets both ends of the curved overhead door with its cheeks through latch travel", () => {
  for (const bulge of [0.07, 0.1]) {
    const bin = AutoMovieArchetypeOverheadBin.part({
      width: 1.2, height: 0.42, depth: 0.56, bulge, mountHeight: 1.8, doorTravel: 85,
      latchTravel: 0.008, mass: 11.5, build: { release: 0.5 },
    });
    const fixture = openPartFixture({ bin });
    try {
      const ref = { target: "part-model", id: "bin" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const ids = (name: string) => scene.parts.filter(({ id }) => id.includes(name)).map(({ id }) => id);
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["gap", "extent"], sites: [] }));
      const shell = ids("doorHinge-shell");
      assert.ok(shell.length);
      for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
        const cheek = ids("cheek" + side);
        assert.ok(cheek.length);
        const x = archetypeExtent(reader, "x", cheek);
        assertNear(sign === 1 ? x.high : x.low, 0.6 * sign, "end cap");
        const gap = requireArchetypeFixture(reader.read({ type: "gap", from: shell, to: cheek, state: {} }));
        assertNear(gap.metres, 0, "inner door arc");
      }
      for (const doorHinge of [0, 42.5, 85]) {
        const theta = doorHinge * Math.PI / 180;
        const latch = fixture.port("bin", "latchFace", { doorHinge, latch: 0.008 });
        assertTriple(latch.at, [
          0, 2.22 - 0.21 * Math.cos(theta) + bulge * Math.sin(theta),
          0.28 + 0.21 * Math.sin(theta) + bulge * Math.cos(theta),
        ], "latch");
      }
    } finally {
      fixture.close();
    }
  }
});

test("omits dry shower outlets and divides the same flow over two nozzle counts", () => {
  for (const threads of [0, 3, 8]) {
    const shower = AutoMovieArchetypeShower.part({
      headRadius: 0.06, build: { ring: 0.6, threads: threads || 3 },
      ...(threads ? { stream: { speed: 1.5, flow: 0.00012, falls: 1.8 } } : {}),
    });
    const fixture = openPartFixture({ shower });
    try {
      const scene = requireArchetypeFixture(fixture.compiler.model.product(
        { target: "part-model", id: "shower" }, { type: "scene" },
      ));
      const outlets = (scene.outputs ?? []).filter(({ to }) => to.type === "stream");
      assert.equal(outlets.length, threads);
      const [x, y, z] = fixture.port("shower", "spray").at;
      for (const { to, factor } of outlets) {
        assert.equal(to.type, "stream");
        const p = scene.parts.find(({ id }) => id === to.part)?.transform?.translation;
        assert.ok(p);
        assertNear(Math.hypot(p.x - x, p.z - z), 0.036, "nozzle ring");
        assertNear(p.y, y, "head");
        assertNear(factor * threads, 0.00012, "total discharge");
      }
    } finally {
      fixture.close();
    }
    if (!threads) readPart(shower, (part) => part.omits("pouring"));
  }
});

test("keeps the heading and hem fixed as a measured curtain acquires its sheet law", () => {
  const fabric = { bending: 1.5e-5, warp: 400, weft: 320, shear: 25, damping: 0.02 };
  for (const cloth of [undefined, { fabric, source: "curtain test specimen" }]) {
    const panel = AutoMovieArchetypeWindowCovering.part({
      kind: "curtainPanel", width: 1.1, length: 2.2, thickness: 0.002, arealMass: 0.3, spacings: 4, cloth,
    });
    readPart(panel, (part) => {
      part.stands("heading", [0, 0, 0]);
      part.stands("lowerHem", [0, -2.2, 0]);
      for (let i = 0; i <= 4; i++)
        part.stands(`eyelet${i}`, [0.55 - 0.275 * i, 0, 0]);
      assertNear(part.weigh().mass, 0.726, "panel mass");
    });
    const result = AutoMovieGeometryModel.assemblePart({ id: "panel", root: { part: panel } });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const sheets = Object.values(result.value.model.yields);
    assert.equal(sheets.length, cloth ? 1 : 0);
    if (cloth) {
      const sheet = sheets[0]!;
      assert.equal(sheet.type, "sheet");
      assert.equal(sheet.along, "y");
      assert.deepEqual(sheet.fabric, fabric);
      assert.equal(sheet.source, cloth.source);
    }
  }
});
