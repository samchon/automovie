import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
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
