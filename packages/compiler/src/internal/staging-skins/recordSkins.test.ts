import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../index";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";

test("solves the skins of a staged body for a declared or a local model, once until it moves otherwise", (): void => {
  const names: string[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => { if (event.type === "execute") names.push(event.name); } });
  const asked = { staging: "barrier", body: "barrier", interval: { start: 0.5, end: 1 } } as const;
  /** How often the skins were solved since the last question. */
  const solves = (): number => names.splice(0).filter((name) => name === "stagingCompilation.skins").length;
  try {
    assert.ok(compiler.add(createBarrierStaging()).success);
    assert.ok(compiler.add(box()).success);
    // A model without a skin over its links has no track, and nothing is wrong with it.
    const first = compiler.staging.skins({ ...asked, model: "box" });
    assert.deepEqual([first.success, first.value], [true, []]);
    assert.equal(solves(), 1);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { target: "model", id: "box" } }).value, []);
    solves();
    assert.ok(compiler.add({ ...box(), id: "unrelated" }).success);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: "box" }), first);
    assert.equal(solves(), 0);
    assert.deepEqual(compiler.staging.skins({ ...asked, interval: { start: 1, end: 1.5 }, model: "box" }).value, []);
    assert.equal(solves(), 1);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { ...box(), id: "local" } }).value, []);

    for (const request of [{ ...asked, body: "nobody", model: "box" }, { ...asked, model: "nothing" }]) {
      const missed = compiler.staging.skins(request);
      assert.ok(!missed.success);
      assert.deepEqual([missed.value, missed.errors[0]?.kind], [null, "reference"]);
    }
  } finally {
    compiler.close();
  }
});
