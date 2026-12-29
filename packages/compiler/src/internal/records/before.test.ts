import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { read } from "../test/read";
import { createDatabase } from "./createDatabase";

describe("A computation that runs again", (): void => {
  test.each([false, true])("the next edit starts from the last version read, undo = %s", (undo) => {
    const db = createDatabase();
    const handed: (number | null | undefined)[] = [];
    const square = AutoMovieCompilerRecording.create({ registry: db }).record<number, number, never>({
      name: "square",
      identity: () => "one",
      compute(_context, input, before) {
        handed.push(before);
        return { success: true, value: input * input };
      },
    });
    const ask = (input: number) =>
      assert.equal(read(db, (context) => square(context, input).value), input * input);
    try {
      ask(2);
      ask(3);
      if (undo) ask(2);
      assert.deepEqual(handed, [undefined, 4]);
      ask(5);
      // Reusing either retained answer does not execute the computation again.
      ask(undo ? 2 : 3);
      ask(5);
      assert.deepEqual(handed, [undefined, 4, undo ? 4 : 9]);
    } finally {
      db.close();
    }
  });

  test("is handed the value of the last version of its own unit, and none on its first run", (): void => {
    const db = createDatabase();
    const handed: (readonly [unit: string, before: unknown])[] = [];
    const ask = AutoMovieCompilerRecording.create({ registry: db }).record<{ readonly unit: string; readonly size: number }, number, never>({
      name: "doubled",
      identity: ({ unit }) => unit,
      compute: (_context, { unit, size }, before) => {
        handed.push([unit, before]);
        return { success: true, value: 2 * size };
      },
    });
    const size = (unit: string, value: number) => (context: IAutoMovieCompilerQueryContext): unknown => ask(context, { unit, size: value }).value;
    try {
      assert.equal(read(db, size("one", 1)), 2);
      assert.equal(read(db, size("other", 5)), 10);
      assert.equal(read(db, size("one", 3)), 6);
      // Two versions in one request: the second one stands beside the first.
      assert.deepEqual(read(db, (context) => [size("one", 4)(context), size("one", 7)(context)]), [8, 14]);
      assert.deepEqual(handed, [["one", undefined], ["other", undefined], ["one", 2], ["one", 6], ["one", 8]]);
    } finally {
      db.close();
    }
  });
});
