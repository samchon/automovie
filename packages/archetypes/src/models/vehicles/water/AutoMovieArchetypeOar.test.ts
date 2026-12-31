import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeOar } from "./AutoMovieArchetypeOar";

const OUTBOARD = AutoMovieArchetypeOar.REFERENCE.oarLength - AutoMovieArchetypeOar.REFERENCE.oarInboard;
const GRIP = AutoMovieArchetypeOar.REFERENCE.gripLength / 2 - AutoMovieArchetypeOar.REFERENCE.oarInboard;

test("an oar rests level in its lock with a grip and a tip", () => {
  readPart(AutoMovieArchetypeOar.part(), (oar) => {
    oar.stands("base", [0, 0, 0]);
    oar.stands("tip", [OUTBOARD, 0, 0]);
    oar.stands("grip", [GRIP, 0, 0]);
    assert.deepEqual(oar.sites(), ["grip", "tip"]);
    oar.refuses(
      { sweep: 70.01 }, { sweep: -70.01 },
      { dip: -0.01 }, { dip: 90.01 },
      { feather: -0.01 }, { feather: 90.01 },
    );
  });
});

test("an oar turns in its lock, lifts about the pin and feathers about the loom", () => {
  readPart(AutoMovieArchetypeOar.part({ oarSweep: 90 }), (oar) => {
    assertTriple(oar.port("tip", { sweep: 90 }).at, [0, 0, -OUTBOARD], "tip sweeps square");
    assertTriple(oar.port("grip", { sweep: 90 }).at, [0, 0, -GRIP], "grip sweeps square");
    const raise = 30 * Math.PI / 180;
    assertTriple(
      oar.port("tip", { dip: 30 }).at,
      [OUTBOARD * Math.cos(raise), OUTBOARD * Math.sin(raise), 0],
      "tip lifts",
    );
    assertTriple(
      oar.port("grip", { dip: 30 }).at,
      [GRIP * Math.cos(raise), GRIP * Math.sin(raise), 0],
      "grip lowers",
    );
    assertTriple(oar.port("tip", { feather: 90 }).at, [OUTBOARD, 0, 0], "tip stays on the loom axis");
    assertTriple(oar.port("tip", { feather: 90 }).along, [0, -1, 0], "blade feathers");
    assertTriple(oar.port("tip", { feather: 90 }).out, [1, 0, 0], "tip faces outboard");
  });
});

test("an oar hangs at rest and lifts from that hang", () => {
  readPart(AutoMovieArchetypeOar.part({ oarRest: 30, oarLower: 15, oarRaise: 45 }), (oar) => {
    const rest = 30 * Math.PI / 180;
    assertTriple(
      oar.port("tip").at,
      [OUTBOARD * Math.cos(rest), -OUTBOARD * Math.sin(rest), 0],
      "tip hangs below level",
    );
    oar.stands("grip", [GRIP * Math.cos(rest), -GRIP * Math.sin(rest), 0]);
    assertTriple(oar.port("tip", { dip: 30 }).at, [OUTBOARD, 0, 0], "lift levels the oar");
    const lift = 15 * Math.PI / 180;
    assertTriple(
      oar.port("tip", { dip: 45 }).at,
      [OUTBOARD * Math.cos(lift), OUTBOARD * Math.sin(lift), 0],
      "lift raises above level",
    );
    oar.refuses({ dip: -16 }, { dip: 46 });
  });
});

test("an oar wears its oar, blade and lock colors and weighs its parts", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const colors = { oar: "#010203", blade: "#040506", oarlock: "#070809" } as const;
    const product = readPartProducts(compiler, AutoMovieArchetypeOar.part({ colors }));
    assert.deepEqual(product.errors, []);
    assert.ok((product.weight?.mass ?? 0) > 0, "the oar weighs its parts");
    const looks = Object.values(product.looks ?? {}).map(({ color }) => color);
    for (const color of Object.values(colors))
      assert.ok(looks.includes(color), `${color} missing from ${looks.join(", ")}`);
    const closed = AutoMovieArchetypeOar.part({ build: { lockClosed: true } });
    const open = AutoMovieArchetypeOar.part();
    assert.ok(Object.keys(closed.uses).some((name) => name.endsWith("/keeper")));
    assert.ok(!Object.keys(open.uses).some((name) => name.endsWith("/keeper")));
    const defaults = readPartProducts(compiler, open);
    assert.deepEqual(defaults.errors, []);
    assert.ok((defaults.weight?.mass ?? 0) > 0);
    assertNear(defaults.weight?.mass ?? 0, product.weight?.mass ?? 0, "same mass without colors");
  } finally {
    compiler.close();
  }
});
