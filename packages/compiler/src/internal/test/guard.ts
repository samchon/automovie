import type { IAutoMovieDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IAutoMovieCompilerExecution } from "../../session";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";

// Drake a09e1934c7ef systems/framework/test/cache_test.cc:251–292,
// MoveIt Task Constructor 8762faeab116 core/test/test_serial.cpp:74–85.
export function guard<Value>(
  snapshots: readonly (readonly IAutoMovieDeclaration[])[],
  bind: (database: IDatabase) => (scope: "whole" | "part") => Value,
  select: (whole: Value) => Value,
  services: readonly string[],
): void {
  const calls: string[] = [];
  const incremental: IDatabase = createDatabase({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "service") calls.push(event.name);
    },
  });
  const read: ReturnType<typeof bind> = bind(incremental);
  try {
    for (const forest of snapshots) {
      const fresh: IDatabase = createDatabase();
      const uncached: IDatabase = createDatabase({ capacity: 0 });
      try {
        for (const database of [incremental, fresh, uncached]) assert.ok(database.submit("", forest).success);
        const plain: ReturnType<typeof bind> = bind(uncached);
        const expected: Value = plain("whole");
        assert.deepStrictEqual(plain("whole"), expected, "non-deterministic query");
        assert.deepStrictEqual(bind(fresh)("whole"), expected, "fresh evaluation");
        assert.deepStrictEqual(read("whole"), expected, "incremental evaluation");
        assert.deepStrictEqual(read("whole"), expected, "repeated evaluation");
        assert.deepStrictEqual(read("part"), select(expected), "scoped evaluation");
      } finally {
        uncached.close();
        fresh.close();
      }
    }
    assert.deepStrictEqual(calls, services);
  } finally {
    incremental.close();
  }
}
