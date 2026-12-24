import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../index";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";

test("solves the skins of a staged body for a declared or a local model, once until it moves otherwise", (): void => {
  const names: string[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => { if (event.type === "execute") names.push(event.name); } });
  const asked = { staging: "barrier", body: "barrier", interval: { start: 0.5, end: 1 } } as const;
  /** How often the skins were solved and a model was prepared since the last question. */
  const count = (): readonly number[] => {
    const taken: readonly string[] = names.splice(0);
    return ["stagingCompilation.skins", "stagingCompilation.skins.model"].map((name) =>
      taken.filter((one) => one === name).length);
  };
  try {
    assert.ok(compiler.add(createBarrierStaging()).success);
    assert.ok(compiler.add(box()).success);
    // A model without a skin over its links has no track, and nothing is wrong with it.
    const first = compiler.staging.skins({ ...asked, model: "box" });
    assert.deepEqual([first.success, first.value], [true, []]);
    assert.deepEqual(count(), [1, 1]);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { target: "model", id: "box" } }).value, []);
    count();
    assert.ok(compiler.add({ ...box(), id: "unrelated" }).success);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: "box" }), first);
    assert.deepEqual(count(), [0, 0]);
    // Another interval is solved by the same preparation, until the model itself changes.
    const later = { ...asked, interval: { start: 1, end: 1.5 }, model: "box" } as const;
    assert.deepEqual(compiler.staging.skins(later).value, []);
    assert.deepEqual(count(), [1, 0]);
    assert.ok(compiler.update(box(3)).success);
    assert.deepEqual(compiler.staging.skins(later).value, []);
    assert.deepEqual(count(), [1, 1]);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { ...box(), id: "local" } }).value, []);

    for (const request of [{ ...asked, body: "nobody", model: "box" }, { ...asked, model: "nothing" }]) {
      const missed = compiler.staging.skins(request);
      assert.ok(!missed.success);
      assert.deepEqual([missed.value, missed.errors[0]?.kind], [null, "reference"]);
    }

    // What is wrong with the motion that a staging goes on from is told by every question.
    const { motion } = compiler.staging.compile({ staging: "barrier" }).value!;
    const late = { continues: { motion, second: motion.interval.end + 1 } };
    for (const answer of [
      compiler.staging.skins({ ...asked, ...late, model: "box" }),
      compiler.staging.loads({ staging: "barrier", ...late, second: 1, side: "left" }),
    ])
      assert.ok([...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].some(({ segments }) => segments[0] === "continues"));
  } finally {
    compiler.close();
  }
});
