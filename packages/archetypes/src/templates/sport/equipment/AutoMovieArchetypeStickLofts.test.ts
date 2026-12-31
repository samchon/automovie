import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBaseballBat } from "./AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCue } from "./AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGolfClub } from "./AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypePoloMallet } from "./AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeSurfboard } from "./AutoMovieArchetypeSurfboard";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("baseball bat declares knob, handle, taper and cupped revolved barrel", () => {
  const part = AutoMovieArchetypeBaseballBat.part();
  assert.deepEqual(Object.keys(part.uses).sort(), ["barrel", "frame", "handle", "knob", "taper"]);
  const barrel = part.uses.barrel;
  assert.ok(barrel && typeof barrel.part === "object" && barrel.part.type === "leaf");
  assert.equal(barrel.part.drawing?.type, "revolve");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "primaryGrip", "supportGrip"]);
});

test("cricket bat uses a lofted blade and ringed round handle", () => {
  const part = AutoMovieArchetypeCricketBat.part();
  const blade = part.uses.blade;
  assert.ok(blade && typeof blade.part === "object" && blade.part.type === "leaf");
  assert.equal(blade.part.element.shape.type, "loft");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["blade", "grip"]);
});

test("field hockey stick declares curved J-head tube arcs and lofted heel and shaft", () => {
  const part = AutoMovieArchetypeFieldHockeyStick.part();
  const heel = part.uses.heel;
  const shaft = part.uses.shaft;
  assert.ok(heel && typeof heel.part === "object" && heel.part.type === "leaf" && heel.part.element.shape.type === "loft");
  assert.ok(shaft && typeof shaft.part === "object" && shaft.part.type === "leaf" && shaft.part.element.shape.type === "loft");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["blade", "grip"]);
});

test("ice hockey stick declares curved blade, leaning shaft and convex heel with handedness", () => {
  const part = AutoMovieArchetypeIceHockeyStick.part();
  const heel = part.uses.heel;
  assert.ok(heel && typeof heel.part === "object" && heel.part.type === "leaf" && heel.part.element.shape.type === "convex");
  const blade = part.uses.blade;
  assert.ok(blade && typeof blade.part === "object" && blade.part.type === "leaf" && blade.part.element.shape.type === "bar");

  const left = readPartProducts(compiler, AutoMovieArchetypeIceHockeyStick.part({ hand: "left" }));
  const right = readPartProducts(compiler, AutoMovieArchetypeIceHockeyStick.part({ hand: "right" }));
  assert.deepEqual(left.errors, []);
  assert.deepEqual(right.errors, []);
  assert.deepEqual([...(left.sites ?? []).map(({ id }) => id)].sort(), ["blade", "grip"]);
});

test("golf club declares lofted head extrusion with headKg split and handedness", () => {
  assert.equal(AutoMovieArchetypeGolfClub.REFERENCE.driver.lie, 90);
  const driver = readPartProducts(compiler, AutoMovieArchetypeGolfClub.part({ kind: "driver", hand: "right" }));
  const iron = readPartProducts(compiler, AutoMovieArchetypeGolfClub.part({ kind: "iron", hand: "left" }));
  assert.deepEqual(driver.errors, []);
  assert.deepEqual(iron.errors, []);
  assert.deepEqual([...(driver.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "head", "primaryGrip", "supportGrip"]);
  assert.ok(driver.weight !== null && Math.abs(driver.weight.mass - 0.29) < 1e-6);
});

test("cue supports whole, butt and shaft pieces with pro taper reference", () => {
  assert.equal(AutoMovieArchetypeCue.REFERENCE.taper, 0.3);
  const whole = readPartProducts(compiler, AutoMovieArchetypeCue.part());
  assert.deepEqual(whole.errors, []);
  assert.deepEqual([...(whole.sites ?? []).map(({ id }) => id)].sort(), ["buttGrip", "shaftGrip", "tip"]);
  const butt = readPartProducts(compiler, AutoMovieArchetypeCue.part({ piece: "butt" }));
  assert.deepEqual(butt.errors, []);
  assert.deepEqual([...(butt.sites ?? []).map(({ id }) => id)].sort(), ["buttGrip"]);
  const shaft = readPartProducts(compiler, AutoMovieArchetypeCue.part({ piece: "shaft" }));
  assert.deepEqual(shaft.errors, []);
  assert.deepEqual([...(shaft.sites ?? []).map(({ id }) => id)].sort(), ["shaftGrip", "tip"]);
});

test("lacrosse crosse declares oval rim, counted laces and refuses negative counts", () => {
  const part = AutoMovieArchetypeLacrosseCrosse.part();
  const rim = part.uses.rim;
  assert.ok(rim && typeof rim.part === "object" && rim.part.type === "leaf" && rim.part.element.shape.type === "path");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.equal(Object.keys(product.solids ?? {}).filter((id) => id.startsWith("mesh")).length, 12);

  const invalid = readPartProducts(compiler, AutoMovieArchetypeLacrosseCrosse.part({ laces: -1 }));
  assert.ok(invalid.errors.length > 0, "negative laces must report a finding");
  assert.equal(Object.keys(invalid.solids ?? {}).filter((id) => id.startsWith("mesh")).length, 0);
});

test("polo mallet supports headLean, headKg and refuses invalid whip links", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePoloMallet.part({ headLean: 10, headKg: 0.2 }));
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "head", "sling"]);

  const invalid = readPartProducts(
    compiler,
    AutoMovieArchetypePoloMallet.part({ whip: { length: 0.4, turn: 20, links: 0 } }),
  );
  assert.ok(invalid.errors.length > 0, "whip links below 1 must report a finding");
});

test("surfboard uses chamfered 3-section loft, thruster fins, rider sites and symmetry", () => {
  const part = AutoMovieArchetypeSurfboard.part({
    fins: "thruster",
    proneBehind: 0.1,
    palmAhead: 0.2,
    palmSpacing: 0.3,
    frontFoot: 0.25,
    rearFoot: 0.45,
  });
  assert.deepEqual(Object.keys(part.uses).sort(), ["board", "finLeft", "finMiddle", "finRight", "frame", "nose", "tail"]);
  const board = part.uses.board;
  assert.ok(board && typeof board.part === "object" && board.part.type === "leaf");
  assert.equal(board.part.element.shape.type, "loft");
  if (board.part.element.shape.type === "loft") {
    const firstSection = board.part.element.shape.outer[0];
    assert.ok(Array.isArray(firstSection) && firstSection.length === 8);
  }

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3.18) < 1e-6);
  assert.ok((product.symmetries?.length ?? 0) === 1);
  assert.ok((product.sites ?? []).some(({ id }) => id === "leftPush"));
  assert.ok((product.sites ?? []).some(({ id }) => id === "frontStance"));
});
