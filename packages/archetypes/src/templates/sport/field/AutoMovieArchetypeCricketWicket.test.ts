import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCricketWicket } from "./AutoMovieArchetypeCricketWicket";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("CricketWicket declares grooved domed stumps, turned bails, spigots and cricketWicket draw laws", () => {
  const part = AutoMovieArchetypeCricketWicket.part();
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(Math.abs(product.bounds.max.y - 0.7112) < 0.02);
  assert.ok(Math.abs(product.bounds.max.x - -product.bounds.min.x) < 1e-6);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1.5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["leftBail", "leftStump", "middleStump", "rightBail", "rightStump"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);

  const solidNames = Object.keys(product.solids ?? {});
  assert.ok(solidNames.some((n) => n.includes("leftStumpFront")));
  assert.ok(solidNames.some((n) => n.includes("middleStumpBack")));
  assert.ok(solidNames.some((n) => n.includes("rightStumpFront")));
  assert.ok(solidNames.some((n) => n.includes("leftBailSpigot")));
  assert.ok(solidNames.some((n) => n.includes("rightBailSpigot")));

  const drawn = part.uses.drawn;
  assert.equal(drawn?.draw?.family, "cricketWicket");
  assert.ok(drawn?.draw?.laws?.grooveFoot !== undefined);
  assert.ok(drawn?.draw?.laws?.grooveTop !== undefined);
  assert.deepEqual((part.fragments ?? []).map(({ id }) => id).sort(), ["leftBailOff", "rightBailOff"]);

  const breakable = AutoMovieArchetypeCricketWicket.part({ dislodge: 1.5 });
  assert.deepEqual(breakable.flight, { use: "drawn" });
  assert.ok(breakable.uses.drawn !== undefined && "type" in breakable.uses.drawn.part && breakable.uses.drawn.part.type === "assembly");
  assert.deepEqual(breakable.uses.drawn.part.flight, { outcome: { fracture: 1.5 } });
});

test("CricketWicket omits bails when requested, honors buried depth, and reports faulty dimensions", () => {
  const withoutBails = readPartProducts(compiler, AutoMovieArchetypeCricketWicket.part({
    bails: false,
    height: 0.75,
    buried: 0.1,
    groove: 0.008,
    grooveWidth: 0.012,
    crown: 0.03,
    massKg: 1.2,
  }));
  assert.deepEqual(withoutBails.errors, []);
  assert.ok(withoutBails.bounds !== null && Math.abs(withoutBails.bounds.min.y - -0.1) < 1e-6);
  assert.ok(withoutBails.weight !== null && Math.abs(withoutBails.weight.mass - 1.2) < 1e-6);
  assert.deepEqual([...(withoutBails.sites ?? []).map(({ id }) => id)].sort(), ["leftStump", "middleStump", "rightStump"]);

  const faulty = readPartProducts(compiler, AutoMovieArchetypeCricketWicket.part({ diameter: -0.02 }));
  assert.ok(faulty.errors.length > 0);
});
