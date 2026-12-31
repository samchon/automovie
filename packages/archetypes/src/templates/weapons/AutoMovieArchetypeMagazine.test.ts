import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeMagazine } from "./AutoMovieArchetypeMagazine";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Magazine part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeMagazine.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.0397) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["column", "feed", "follower", "grip", "rest"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["follower"]);
});

test("Magazine honors curve, feed lips, followerDrop, front offset and tapered loaded round", () => {
  const mag = AutoMovieArchetypeMagazine.part({
    kind: "rifle",
    loaded: true,
    curve: 8,
    upperCurve: 14,
    lip: 0.003,
    lipLength: 0.02,
    front: 0.01,
    followerDrop: 0.03,
    noseLength: 0.018,
    tipDiameter: 0.0025,
    build: { wall: 0.002 },
  });
  assert.ok(mag.uses.upperShell !== undefined);
  assert.ok(mag.uses.leftLip !== undefined && mag.uses.rightLip !== undefined);
  const round = mag.uses.round?.part;
  assert.ok(round !== undefined && round.type === "leaf" && round.element.shape.type === "tube");
  assert.equal(round.element.shape.stations.length, 3);
});
