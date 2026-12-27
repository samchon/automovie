import assert from "node:assert/strict";
import { test } from "vitest";

import { trackAnswers } from "./trackAnswers";

interface IAnswer {
  readonly second: number;
}

type Key = Parameters<Parameters<ReturnType<typeof trackAnswers<IAnswer>>>[0]>[0];

interface IRecord {
  readonly inputs: Key;
  readonly value: IAnswer | null;
}

test.each([64, 128])("one comparison per prior answer and one retained prefix for %i targets", (length) => {
  let reads = 0;
  const counted = (second: number): IAnswer => ({
    get second() { ++reads; return second; },
  });
  const initial = Array.from({ length }, (_, i) => counted(i));
  const saved: IRecord[] = [];
  const cold = trackAnswers(initial, undefined, 0);
  for (let i = 0; i < length; ++i)
    cold((inputs) => {
      const value = counted(length + i);
      saved.push({ inputs, value });
      return { success: true, value };
    });
  assert.equal(reads, 0);
  assert.equal(saved.reduce((n, { inputs }) => n + (inputs.initial?.length ?? 0), 0), length);
  assert.equal(saved[0]!.inputs.initial, initial);
  const warm = trackAnswers(Array.from({ length }, (_, second) => ({ second })), [null, ...saved], 1);
  for (let i = 0; i < length; ++i)
    warm(({ prefix }) => {
      assert.equal(prefix, saved[i]!.inputs.prefix);
      return { success: true, value: { second: length + i } };
    });
  assert.equal(reads, 2 * length);
});

test("a different earlier answer or a missing solve invalidates the rest of its pass", () => {
  const initial = [{ second: 1 }, { second: 3 }];
  const saved: IRecord[] = [];
  const first = trackAnswers(initial, undefined, 0);
  for (const value of [{ second: 2 }, null, { second: 4 }])
    first((inputs) => {
      saved.push({ inputs, value });
      return { success: true, value };
    });
  for (const change of ["order", "value", "hole", "shift", "failure", "same"]) {
    const before = [...saved] as (IRecord | null)[];
    if (change === "hole") before[1] = null;
    if (change === "shift") before.splice(1, 1);
    const next = trackAnswers(change === "order" ? [...initial].reverse() : initial, before, 0);
    const hits: boolean[] = [];
    for (const [index, { inputs, value }] of saved.entries())
      next(({ prefix }) => {
        hits.push(prefix === inputs.prefix);
        if (index === 0 && change === "failure") return { success: false, errors: [], value: null };
        return { success: true, value: change === "value" && index === 0 ? { second: 5 } : value };
      });
    assert.deepEqual(hits, [change !== "order", change === "same", change === "same"], change);
  }
  assert.deepEqual(initial.map(({ second }) => second), [1, 3]);
});

test("one target per pass keeps no intermediate arrays and a changed pass breaks the sorted prefix", () => {
  const saved: IRecord[] = [];
  const cold = trackAnswers<IAnswer>([], undefined, 0);
  for (let pass = 0; pass < 128; ++pass)
    cold((inputs) => {
      const value = { second: 127 - pass };
      saved.push({ inputs, value });
      return { success: true, value };
    }, pass);
  assert.equal(saved.filter(({ inputs }) => inputs.initial !== null).length, 1);
  const warm = trackAnswers<IAnswer>([], saved, 0);
  for (const [pass, { inputs, value }] of saved.entries())
    warm(({ prefix }) => {
      assert.equal(prefix === inputs.prefix, pass < 63);
      return { success: true, value };
    }, pass === 63 ? 62 : pass);
});
