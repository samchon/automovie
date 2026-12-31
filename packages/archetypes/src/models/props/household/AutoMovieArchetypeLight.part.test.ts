import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

test.each(AutoMovieArchetypeLight.KINDS)("declares %s through Light.part with its light site", (kind) => {
  const part = AutoMovieArchetypeLight.part({ kind });
  assert.ok("light" in (part.sites ?? {}), `${kind} exposes light`);
  readObjects({ light: part }, ({ weigh, site }) => {
    assert.ok(weigh("light").mass > 0, `${kind} has positive mass`);
    const out = site("light", "light").out;
    assert.ok(Math.abs(out[1]) > 0.99, `${kind} light faces along Y`);
  });
});

test.each([0.003, 0.004])("stops the lantern bail on its %d m wire through Light.part", (wire) => {
  const lantern = AutoMovieArchetypeLight.part({ kind: "lantern", wire, fount: 0.085, bail: 0.37 });
  const radius = wire / 2;
  const reach = 0.37 - radius - 0.085;
  const stop = 90 + Math.asin((0.085 - radius) / reach) * 180 / Math.PI;
  readObjects({ lantern }, ({ site }) => {
    assertTriple(site("lantern", "hook").at, [0, 0.37 - radius, 0], "raised handle");
    assertTriple(site("lantern", "grip", { bail: 90 }).at, [0, 0.085, -reach], "level");
    const contact = site("lantern", "grip", { bail: stop - 1e-6 });
    assert.ok(Math.abs(contact.at[1] - radius) < 1e-6, "tangent to the floor");
    assertTriple(site("lantern", "light", { bail: 90 }).at, [0, 0.085, 0], "burner stays");
  });
  readPart(lantern, (lamp) => lamp.refuses({ bail: stop + 0.01 }));
});

test.each(["tableLamp", "floorLamp"] as const)("a thicker %s spoke adds metal at the same socket", (kind) =>
  readObjects({
    thin: AutoMovieArchetypeLight.part({ kind, spoke: 0.003 }),
    thick: AutoMovieArchetypeLight.part({ kind, spoke: 0.005 }),
  }, ({ site, weigh }) => {
    assert.deepEqual(site("thin", "light"), site("thick", "light"));
    assert.deepEqual(site("thin", "grip"), site("thick", "grip"));
    assert.ok(weigh("thick").mass > weigh("thin").mass);
  }));

test.each(["tableLamp", "floorLamp"] as const)("the %s selector keeps the shade when a spoke count fails", (kind) => {
  const compiler = new AutoMovieCompiler();
  try {
    const read = (spokes: number) => readPartProducts(compiler, AutoMovieArchetypeLight.part({
      kind, spokes, spoke: 0.004, shadeMass: 0.25,
    }));
    const pair = read(2);
    assert.deepEqual(pair.errors, []);
    const rods = (solids: typeof pair.solids) =>
      Object.keys(solids!).flatMap((id) => id.match(/spoke\d+/g) ?? []).sort();
    assert.deepEqual(rods(pair.solids), ["spoke0", "spoke1"]);
    const four = read(4);
    assert.deepEqual(four.errors, []);
    assert.deepEqual(rods(four.solids), ["spoke0", "spoke1", "spoke2", "spoke3"]);
    assert.ok(four.weight!.mass > pair.weight!.mass);
    assert.deepEqual(four.sites, pair.sites);
    for (const count of [0, 1.5]) {
      const broken = read(count);
      const faults = broken.errors.filter(({ path }) => path.endsWith(".spokes"));
      assert.deepEqual(faults.map(({ kind, value }) => [kind, value]), [["range", count]]);
      assert.deepEqual(rods(broken.solids), []);
      assert.deepEqual(broken.sites, pair.sites);
      assert.ok(broken.weight!.mass < pair.weight!.mass);
      const remaining = Object.entries(pair.solids!).filter(([name]) => !name.includes("spoke"));
      assert.ok(remaining.some(([name]) => name.includes("shade")));
      assert.deepEqual(broken.solids, Object.fromEntries(remaining));
    }
  } finally {
    compiler.close();
  }
});

test("the selector delivers measured candle and torch lengths and both pendant swings", () => {
  const candle = AutoMovieArchetypeLight.part({ kind: "candle", length: 0.18, wick: 0.008, diameter: 0.03 });
  const torch = AutoMovieArchetypeLight.part({ kind: "fireTorch", length: 0.92, headLength: 0.2, headDiameter: 0.075 });
  const lamp = AutoMovieArchetypeLight.part({ kind: "pendant", cord: 0.798, wall: 0.002, sway: 25 });
  readObjects({ candle, torch, lamp }, ({ site }) => {
    assertTriple(site("candle", "light").at, [0, 0.18, 0], "wick");
    assertTriple(site("torch", "grip").at, [0, 0.36, 0], "under the head");
    assertTriple(site("torch", "light").at, [0, 0.92, 0], "torch flame");
    for (const angle of [-25, -12.5, 0, 12.5, 25]) {
      const a = angle * Math.PI / 180;
      assertTriple(site("lamp", "light", { swing: angle }).at,
        [0, -0.8 * Math.cos(a), -0.8 * Math.sin(a)], "front and back");
      assertTriple(site("lamp", "light", { swingSide: angle }).at,
        [0.8 * Math.sin(a), -0.8 * Math.cos(a), 0], "left and right");
      assertTriple(site("lamp", "hook", { swing: angle, swingSide: angle }).at, [0, 0, 0], "pivot");
    }
  });
  readPart(lamp, (hung) => hung.refuses(
    { swing: 26 }, { swing: -26 }, { swingSide: 26 }, { swingSide: -26 },
  ));
});
