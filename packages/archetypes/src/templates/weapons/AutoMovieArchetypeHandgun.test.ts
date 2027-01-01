import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Handgun part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHandgun.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.708) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["chamber", "ejection", "frontSight", "grip", "magazine", "magazineDrop", "mouth", "sight", "slide", "trigger", "triggerFace"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["magazineDrop", "magazineRelease", "slide", "slideStop", "trigger"]);
});

test("Handgun emits loaded rounds and separates revolver chambers on the cylinder leaf", () => {
  const pistol = AutoMovieArchetypeHandgun.part({
    frame: "fullSize",
    loaded: true,
    colors: { rounds: "#c29d48" },
  });
  const round = pistol.uses.chamberRound?.part;
  assert.ok(round !== undefined && round.type === "leaf" && round.element.color === "#c29d48");

  const revolver = AutoMovieArchetypeHandgun.part({
    frame: "revolver",
    loaded: true,
    colors: { rounds: "#b88d3a" },
  });
  assert.equal(revolver.sites?.chamber1?.use, "cylinder");
  assert.equal(revolver.sites?.chamber6?.use, "cylinder");
  assert.ok(revolver.uses.round1 !== undefined && revolver.uses.round6 !== undefined);
  const cyl = revolver.uses.cylinder?.part;
  assert.ok(cyl !== undefined && cyl.type === "leaf" && cyl.sites?.chamber1 !== cyl.sites?.chamber2);

  const flintlock = AutoMovieArchetypeHandgun.part({
    frame: "flintlock",
    loaded: true,
    colors: { ball: "#55585c" },
  });
  const ball = flintlock.uses.ball?.part;
  assert.ok(ball !== undefined && ball.type === "leaf" && ball.element.color === "#55585c");
});

test("Handgun gives each frame its legacy sites, controls and masses", () => {
  const pistolSites = ["chamber", "ejection", "frontSight", "grip", "magazine", "magazineDrop", "mouth", "sight", "slide", "trigger", "triggerFace"];
  const cases = [
    ["fullSize", pistolSites, ["magazineDrop", "magazineRelease", "slide", "slideStop", "trigger"], 0.708],
    ["compact", pistolSites, ["magazineDrop", "magazineRelease", "slide", "slideStop", "trigger"], 0.67],
    ["revolver", ["chamber1", "chamber2", "chamber3", "chamber4", "chamber5", "chamber6", "cylinder", "frontSight", "gate", "grip", "hammer", "mouth", "sight", "trigger", "triggerFace"], ["cylinder", "gate", "hammer", "trigger"], 1.15666],
    ["flintlock", ["cock", "frizzen", "frontSight", "grip", "mouth", "pan", "sight", "spur", "trigger", "triggerFace"], ["cock", "frizzen", "trigger"], 1.17945],
  ] as const;
  for (const [frame, sites, controls, mass] of cases) {
    const product = readPartProducts(compiler, AutoMovieArchetypeHandgun.part({ frame, ...(frame === "flintlock" ? { loaded: true } : {}) }));
    assert.deepEqual(product.errors, [], frame);
    assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), [...sites].sort(), `${frame} sites`);
    assert.deepEqual(Object.keys(product.controls ?? {}).sort(), [...controls].sort(), `${frame} controls`);
    assert.ok(Math.abs(product.weight!.mass - mass) <= 1e-6, `${frame} mass`);
  }
  const loaded = readPartProducts(compiler, AutoMovieArchetypeHandgun.part({ loaded: true }));
  assert.ok(Math.abs(loaded.weight!.mass - 0.945) <= 1e-6, "loaded g17 mass");
  const stated = readPartProducts(compiler, AutoMovieArchetypeHandgun.part({ width: 0.03, kg: 0.8, loaded: true, load: 0.1 }));
  assert.ok(Math.abs(stated.weight!.mass - 0.9) <= 1e-9, "stated kg plus load");
});

test("Handgun slide moves back along -Z with sights and ejection while the muzzle stays fixed", () => {
  const bounds = readPartProducts(compiler, AutoMovieArchetypeHandgun.part());
  assert.ok(bounds.bounds !== null && Math.abs(bounds.bounds.max.y - 0.139) <= 1e-9, "slide top at stated height");
  readObjects({ g17: AutoMovieArchetypeHandgun.part(), bored: AutoMovieArchetypeHandgun.part({ build: { bore: 0.018, slide: { rack: 0.05 } } }) }, ({ site }) => {
    assertTriple(site("g17", "sight").at, [0, 0.139, -0.01], "rear sight", 1e-9);
    assertTriple(site("g17", "frontSight").at, [0, 0.139, 0.155], "front sight", 1e-9);
    assertTriple(site("g17", "frontSight", { slide: 0.04 }).at, [0, 0.139, 0.115], "racked front sight", 1e-9);
    assertTriple(site("g17", "sight", { slide: 0.04 }).at, [0, 0.139, -0.05], "racked rear sight", 1e-9);
    assertTriple(site("g17", "ejection", { slide: 0.04 }).at, [0.009, 0.139, 0.061], "racked ejection", 1e-9);
    assertTriple(site("g17", "mouth", { slide: 0.04 }).at, [0, 0.124, 0.182], "fixed muzzle", 1e-9);
    assertTriple(site("g17", "chamber").at, [0, 0.124, 0.068], "chamber at breech", 1e-9);
    assertTriple(site("bored", "chamber").at, [0, 0.121, 0.068], "chamber with bore override", 1e-9);
    assertTriple(site("g17", "trigger").at, [0, 0.091, 0.07], "trigger rest", 1e-9);
    assertTriple(site("g17", "trigger", { trigger: 0.0125 }).at, [0, 0.091, 0.0575], "trigger pulled", 1e-9);
    assertTriple(site("g17", "magazineDrop", { magazineDrop: 0.111 }).at, [0, -0.111, 0.026], "dropped magazine", 1e-9);
    assertTriple(site("g17", "magazine", { magazineDrop: 0.111 }).at, [0, 0, 0.026], "fixed well", 1e-9);
    assertTriple(site("bored", "mouth").at, [0, 0.121, 0.182], "bore moves mouth line", 1e-9);
    assertTriple(site("bored", "frontSight", { slide: 0.05 }).at, [0, 0.139, 0.105], "authored rack travel", 1e-9);
  });
});

test("Handgun revolver advances its cylinder with the hammer and swings its gate", () => {
  const full = ((1.75 * 0.0254) / 0.045) * (180 / Math.PI);
  readObjects({ gun: AutoMovieArchetypeHandgun.part({ frame: "revolver" }) }, ({ site }) => {
    const places = [1, 2, 3, 4, 5, 6].map((k) => site("gun", `chamber${k}`).at);
    assertTriple(places[0]!, [0, 5.5 * 0.0254 - 0.015, places[0]![2]], "first chamber", 1e-9);
    assert.ok(places[1]![0] < 0, "second chamber to shooter's right");
    const cocked = site("gun", "chamber1", { hammer: full }).at;
    const taken = places.findIndex((place) =>
      place.every((value, axis) => Math.abs(value - cocked[axis]!) <= 1e-9));
    assert.ok(taken === 1 || taken === 5, `chamber ${taken + 1}`);
    assert.ok(site("gun", "hammer", { hammer: full }).at[2] < site("gun", "hammer").at[2], "hammer falls back");
    assert.ok(site("gun", "gate", { gate: 90 }).at[0] < site("gun", "gate").at[0], "gate swings out");
  });
});

test("Handgun flintlock holds its pan while cock and frizzen move", () => {
  readObjects({ gun: AutoMovieArchetypeHandgun.part({ frame: "flintlock" }) }, ({ site }) => {
    const pan = [-0.03, 0.14, 0.1834] as const;
    assertTriple(site("gun", "pan").at, pan, "pan rest", 1e-9);
    assertTriple(site("gun", "pan", { cock: 50, frizzen: 60 }).at, pan, "pan cocked", 1e-9);
    assertTriple(site("gun", "pan").out, [0, 1, 0], "pan faces up", 1e-9);
    assert.ok(site("gun", "spur", { cock: 50 }).at[2] < site("gun", "spur").at[2], "spur back");
    assert.ok(site("gun", "frizzen", { frizzen: 60 }).at[2] > site("gun", "frizzen").at[2], "frizzen forward");
  });
});

test("revolver displays six chamber inserts while the measured charge is the historical five-round difference", () => {
  const loaded = AutoMovieArchetypeHandgun.part({ frame: "revolver", loaded: true });
  const empty = AutoMovieArchetypeHandgun.part({ frame: "revolver" });
  for (const gun of [empty, loaded]) {
    const cylinder = gun.uses.cylinder!.part;
    assert.ok(cylinder.type === "leaf");
    const shape = cylinder.element.shape;
    assert.ok(shape.type === "extrusion");
    assert.equal(shape.holes?.length, 6);
    const product = readPartProducts(compiler, gun);
    assert.deepEqual(product.errors, []);
    const chambers = product.sites!.filter(({ id }) => /^chamber[1-6]$/.test(id));
    assert.equal(chambers.length, 6);
    for (const { id, frame } of chambers) {
      const angle = (Number(id.slice(-1)) - 1) * Math.PI / 3;
      const { x, y, z } = frame.translation;
      assertTriple([x, y, z], [
        -0.0136 * Math.sin(angle), 5.5 * 0.0254 - 0.015 - 0.0136 + 0.0136 * Math.cos(angle), 0.07,
      ], id, 1e-9);
    }
  }
  for (let i = 1; i <= 6; i++) {
    assert.equal(empty.uses["round" + i], undefined);
    assert.equal(loaded.joins["round" + i]!.from.use, "cylinder");
  }
  readObjects({ empty, loaded }, ({ weigh }) => {
    assert.ok(Math.abs(weigh("loaded").mass - weigh("empty").mass - (46.02 - 40.8) * 0.45359237 / 16) < 1e-9);
  });
});

test("revolver and flintlock bind the sear to trigger travel and add only the active load", () => {
  for (const frame of ["revolver", "flintlock"] as const) {
    for (const loaded of [false, true]) {
      const gun = AutoMovieArchetypeHandgun.part({
        frame, loaded, kg: 1.2, load: 0.05, triggerTravel: 0.01, build: { release: 0.4, bore: 0.018 },
      });
      const product = readPartProducts(compiler, gun);
      assert.deepEqual(product.errors, []);
      assert.ok(Math.abs(product.weight!.mass - (loaded ? 1.25 : 1.2)) < 1e-9);
      const sear = product.couplings?.find((coupling) => coupling.id === (frame === "revolver" ? "hammerSear" : "cockSear"));
      assert.ok(sear?.type === "sum");
      assert.equal(sear.while?.[0]?.coordinate.of, "trigger");
      assert.equal(sear.while?.[0]?.range.most, 0.004);
      readObjects({ gun }, ({ site }) => {
        assert.ok(Math.abs(site("gun", "mouth").at[1] - ((frame === "revolver" ? 0.1397 : 0.14) - 0.018)) < 1e-9);
        for (const trigger of [0, 0.004, 0.01, 0]) {
          const center = site("gun", "trigger", { trigger }).at;
          const face = site("gun", "triggerFace", { trigger }).at;
          assert.ok(Math.abs(face[2] - center[2] - 0.01) < 1e-9);
        }
      });
    }
  }
});

test("the sear holds through the release threshold and frees the next stroke above it", () => {
  for (const [frame, joint, full] of [
    ["flintlock", "cock", 55], ["revolver", "hammer", 60],
  ] as const) {
    const gun = AutoMovieArchetypeHandgun.part({
      frame, triggerTravel: 0.01, build: { release: 0.4, hammerTravel: { full: 60 } },
    });
    const start = { [joint]: 0, trigger: 0 };
    const held = { [joint]: full, trigger: 0 };
    for (const trigger of [0.0039, 0.004, 0.0041])
      assertPartPlay(gun, [start, held, { ...held, trigger }, { ...start, trigger }],
        trigger > 0.004 ? undefined : joint + "Sear");
  }
});
