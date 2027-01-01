import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Bow part declares its public places, controls, string lines and mass", () => {
  const bow = AutoMovieArchetypeBow.part();
  const product = readPartProducts(compiler, bow);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.9) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "lowerLimb", "nock", "rest", "upperLimb"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["string"]);
  assert.deepEqual(Object.keys(bow.lines ?? {}).sort(), ["lowerString", "upperString"]);
});

test("Bow supports crossbow cranequin and stirrup spanning variants with sear and crank couplings", () => {
  const cranequinBow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin" });
  const cranequin = readPartProducts(compiler, cranequinBow);
  assert.deepEqual(cranequin.errors, []);
  assert.deepEqual(Object.keys(cranequin.controls ?? {}).sort(), ["crank", "string", "trigger"]);
  assert.deepEqual(
    (cranequinBow.rig?.couplings ?? []).map((c) => c.id).sort(),
    ["stringPush", "stringSear"],
  );
  assert.ok(cranequin.sites?.some(({ id }) => id === "stirrup"));
  assert.ok(cranequin.sites?.some(({ id }) => id === "crankGrip"));

  const stirrupBow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "stirrup" });
  const stirrup = readPartProducts(compiler, stirrupBow);
  assert.deepEqual(stirrup.errors, []);
  assert.deepEqual(Object.keys(stirrup.controls ?? {}).sort(), ["string", "trigger"]);
  assert.deepEqual(
    (stirrupBow.rig?.couplings ?? []).map((c) => c.id).sort(),
    ["stringSear"],
  );
});

test("Bow wires limbFlex turn bends, brace offset, colors and attaches nock to the sliding string leaf", () => {
  const bow = AutoMovieArchetypeBow.part({
    limbFlex: 24,
    brace: 0.16,
    colors: { riser: "#112233", limbs: "#223344", nock: "#334455", string: "#445566" },
  });
  assert.ok(bow.bends !== undefined && bow.bends.length === 2);
  assert.equal(bow.sites?.nock?.use, "string");
  assert.equal((bow.bends[0] as { readonly bend: { readonly turn?: number } }).bend.turn, 24);
  assert.equal(bow.lines?.upperString?.color, "#445566");
  const riser = bow.uses.riser!.part;
  assert.ok(riser.type === "leaf");
  assert.equal(riser.element.color, "#112233");
  const track = riser.ports.stringTrack;
  assert.ok(track && "xyz" in track.frame);
  assert.equal(track.frame.xyz[2], 0.16);
});

test("Bow length, mass and authored overrides keep independent extents and references", () => {
  const longbow = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "longbow" }));
  assert.deepEqual(longbow.errors, []);
  assert.ok(Math.abs(longbow.weight!.mass - 0.9) <= 1e-6, "longbow mass");
  assert.ok(Math.abs((longbow.bounds!.max.y - longbow.bounds!.min.y) - 1.8) <= 1e-9, "longbow length");
  assert.ok(Math.abs(longbow.bounds!.min.y + 0.9) <= 1e-9, "longbow foot");
  const longer = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "longbow", length: 2 }));
  assert.ok(Math.abs((longer.bounds!.max.y - longer.bounds!.min.y) - 2) <= 1e-9, "authored length");
  const heavy = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "longbow", kg: 1.2 }));
  assert.ok(Math.abs(heavy.weight!.mass - 1.2) <= 1e-6, "authored mass");
  for (const spanning of ["cranequin", "stirrup"] as const) {
    const crossbow = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "crossbow", spanning }));
    assert.deepEqual(crossbow.errors, []);
    assert.ok(Math.abs(crossbow.weight!.mass - 2.8) <= 1e-6, `${spanning} mass`);
    assert.ok(Math.abs((crossbow.bounds!.max.y - crossbow.bounds!.min.y) - 0.85) <= 1e-9, `${spanning} length`);
    assert.ok(Math.abs(crossbow.bounds!.min.y + 0.425) <= 1e-9, `${spanning} foot`);
  }
});

test("Bow draw moves symmetric tips and keeps both half-strings taut through staged poses", () => {
  readObjects({ bow: AutoMovieArchetypeBow.part({ kind: "longbow", length: 1.8, drawTravel: 0.55, limbFlex: 28 }) }, ({ site }) => {
    const restTip = site("bow", "upperLimb").at;
    for (const string of [0, 0.275, 0.55]) {
      const nock = site("bow", "nock", { string }).at;
      assertTriple(nock, [0, 0, string], `nock at ${string}`, 1e-9);
      const upper = site("bow", "upperLimb", { string }).at;
      const lower = site("bow", "lowerLimb", { string }).at;
      assertTriple(lower, [upper[0], -upper[1], upper[2]], `paired tips at ${string}`, 1e-9);
      assert.ok(Math.abs(Math.hypot(upper[0] - nock[0], upper[1] - nock[1], upper[2] - nock[2]) - 0.9) <= 1e-9, "upper half-string");
      assert.ok(Math.abs(Math.hypot(lower[0] - nock[0], lower[1] - nock[1], lower[2] - nock[2]) - 0.9) <= 1e-9, "lower half-string");
    }
    const drawnTip = site("bow", "upperLimb", { string: 0.55 }).at;
    assert.ok(Math.hypot(drawnTip[0] - restTip[0], drawnTip[1] - restTip[1], drawnTip[2] - restTip[2]) > 0.05, "limb moves");
  });
});

test("Bow brace offsets the nock track and preserves its rest half-string length", () => {
  const brace = 0.16;
  const kept = Math.hypot(0.9, brace);
  readObjects({ bow: AutoMovieArchetypeBow.part({ kind: "longbow", length: 1.8, brace, drawTravel: 0.55 }) }, ({ site }) => {
    const nock = site("bow", "nock").at;
    assertTriple(nock, [0, 0, brace], "braced nock", 1e-9);
    for (const string of [0, 0.275, 0.55]) {
      const moved = site("bow", "nock", { string }).at;
      assertTriple(moved, [0, 0, brace + string], "nock travel from brace", 1e-9);
      const tip = site("bow", "upperLimb", { string }).at;
      assert.ok(Math.abs(Math.hypot(tip[0] - moved[0], tip[1] - moved[1], tip[2] - moved[2]) - kept) <= 1e-9, "braced half-string");
    }
  });
});

test("Bow crossbow trigger face slides toward the finger with a fixed grip", () => {
  for (const spanning of ["cranequin", "stirrup"] as const) {
    readObjects({ bow: AutoMovieArchetypeBow.part({ kind: "crossbow", spanning, triggerTravel: 0.012 }) }, ({ site }) => {
      const grip = site("bow", "grip");
      for (const trigger of [0, 0.006, 0.012]) {
        const face = site("bow", "triggerFace", { trigger });
        assertTriple(face.out, [0, -1, 0], `${spanning} trigger face`, 1e-9);
        assertTriple(face.at, [0, -0.06 + trigger, 0.2125], `${spanning} trigger at ${trigger}`, 1e-9);
        assert.deepEqual(site("bow", "grip", { trigger }), grip);
      }
    });
  }
});

test("Bow crossbow crank drives the string and sear catches until the trigger passes release", () => {
  const cranequin = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin", drawTravel: 0.24 });
  const start = { string: 0, crank: 0 };
  const wound = { string: 0.024, crank: 1080 };
  assertPartPlay(cranequin, [start, wound, { ...wound, crank: 0 }]);
  assertPartPlay(cranequin, [start, { string: 0, crank: 1080 }], "stringPush");
  for (const spanning of ["stirrup", "cranequin"] as const) {
    const bow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning, drawTravel: 0.24, triggerTravel: 0.012 });
    const rest = { string: 0, trigger: 0 };
    const drawn = { string: 0.24, trigger: 0 };
    assertPartPlay(bow, [rest, drawn, { ...drawn, trigger: 0.012 }, { ...rest, trigger: 0.012 }]);
    assertPartPlay(bow, [rest, drawn, rest], "stringSear");
  }
});

test("crossbow front contact follows the actual twelve millimetre trigger block", () => {
  for (const spanning of ["stirrup", "cranequin"] as const) {
    const bow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning, length: 0.85, triggerTravel: 0.012 });
    readObjects({ bow }, ({ site, port }) => {
      for (const trigger of [0, 0.006, 0.012, 0]) {
        const face = site("bow", "triggerFace", { trigger });
        const track = port("bow", "joint:trigger", { trigger });
        assertTriple(face.out, [0, 0, 1], "front normal", 1e-9);
        assertTriple(face.at, [track.at[0], track.at[1] - 0.015, track.at[2] + 0.006], "front center", 1e-9);
      }
    });
  }
});
