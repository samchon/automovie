import assert from "node:assert/strict";
import { test } from "vitest";

import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

test("an answer that equals the one before is walked once and never taken into the store", (): void => {
  const db: IDatabase = createDatabase();
  const reads: number[] = [];
  const letters: ReturnType<typeof query<{ readonly count: number }>> = query(db, "letters", (context, id) => {
    const name: string = context.member("sequence", id)!.field("name")!.value!;
    const run: number = reads.push(0) - 1;
    return { get count(): number { ++reads[run]!; return name.length; } };
  });
  db.submit("", [sequence("a", "red")]);
  assert.equal(read(db, (context) => letters(context, "a")).count, 3);
  db.submit("", { update: [sequence("a", "tan")] });
  assert.equal(read(db, (context) => letters(context, "a")).count, 3);
  assert.equal(reads[1], 1);
  db.submit("", { update: [sequence("a", "blue")] });
  assert.equal(read(db, (context) => letters(context, "a")).count, 4);
  db.close();
});
