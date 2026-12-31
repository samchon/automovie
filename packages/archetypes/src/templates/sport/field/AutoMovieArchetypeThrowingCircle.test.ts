import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeThrowingCircle } from "./AutoMovieArchetypeThrowingCircle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("ThrowingCircle shot declares rim, side/sector lines, curved stop board, stopFoot and throwingCircle draw laws", () => {
  const part = AutoMovieArchetypeThrowingCircle.part();
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["circle"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);

  const solidNames = Object.keys(product.solids ?? {});
  for (const piece of ["circle", "rim", "leftLine", "rightLine", "leftSectorLine", "rightSectorLine", "stopBoard", "stopFoot"]) {
    assert.ok(solidNames.some((name) => name.includes(piece)), `missing ${piece}`);
  }

  const drawn = part.uses.drawn;
  assert.equal(drawn?.draw?.family, "throwingCircle");
  assert.ok(drawn?.draw?.laws?.sectorNear !== undefined);
  assert.ok(drawn?.draw?.laws?.stopEnd !== undefined);
  assert.ok(drawn?.draw?.laws?.stopChord !== undefined);
});

test("ThrowingCircle supports discus circle without stop board and javelin runway with curved scratch arc", () => {
  const discus = readPartProducts(compiler, AutoMovieArchetypeThrowingCircle.part({ event: "discus", stopBoard: false }));
  assert.deepEqual(discus.errors, []);
  assert.deepEqual([...(discus.sites ?? []).map(({ id }) => id)].sort(), ["circle"]);
  assert.ok(!Object.keys(discus.solids ?? {}).some((name) => name.includes("stopBoard")));

  const runwayPart = AutoMovieArchetypeThrowingCircle.part({ runway: true });
  const runway = readPartProducts(compiler, runwayPart);
  assert.deepEqual(runway.errors, []);
  assert.deepEqual([...(runway.sites ?? []).map(({ id }) => id)].sort(), ["arc"]);
  const runwaySolids = Object.keys(runway.solids ?? {});
  for (const piece of ["runway", "arc", "leftEdgeLine", "rightEdgeLine", "leftEndLine", "rightEndLine", "leftSectorLine", "rightSectorLine"]) {
    assert.ok(runwaySolids.some((name) => name.includes(piece)), `missing ${piece}`);
  }
  assert.ok(runwayPart.uses.drawn?.draw?.laws?.arcReach !== undefined);
  assert.ok(runwayPart.uses.drawn?.draw?.laws?.arcEnd !== undefined);
});
