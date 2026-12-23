import type { IAutoMovieCompilerRecords } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "../internal/database";
import { read } from "../internal/test/read";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";

describe("Records of a session", (): void => {
  const sum = (runs: number[]): IAutoMovieCompilerRecords.IDefinition<{ readonly a: number; readonly b: number }, number, "range"> => ({
    name: "test.sum",
    compute: (_context, input) => {
      runs.push(input.a);
      return { success: true, value: input.a + input.b };
    },
  });

  test("an equal input is answered without a second run", (): void => {
    const db = createDatabase();
    const runs: number[] = [];
    const add = AutoMovieCompilerRecording.create({ registry: db }).record(sum(runs));
    for (const input of [{ a: 1, b: 2 }, { b: 2, a: 1 }]) assert.equal(read(db, (context) => add(context, input)).value, 3);
    assert.equal(runs.length, 1);
    assert.equal(read(db, (context) => add(context, { a: 2, b: 2 })).value, 4);
    assert.equal(runs.length, 2);
    db.close();
  });

  test("versions of one identity are each answered right", (): void => {
    const db = createDatabase();
    const last = AutoMovieCompilerRecording.create({ registry: db }).record<{ readonly id: string; readonly v: number }, number, never>({
      name: "test.last", identity: (input) => input.id, compute: (_context, input) => ({ success: true, value: input.v }),
    });
    assert.deepEqual([1, 2, 1].map((v) => read(db, (context) => last(context, { id: "x", v })).value), [1, 2, 1]);
    db.close();
  });

  test("a name used twice is a fault of the program", (): void => {
    const db = createDatabase();
    const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
    records.record(sum([]));
    assert.throws(() => records.record(sum([])));
    db.close();
  });
});
