import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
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
