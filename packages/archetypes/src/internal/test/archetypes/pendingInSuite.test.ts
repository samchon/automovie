import assert from "node:assert/strict";
import { test } from "vitest";

import { pendingInSuite } from "./pendingInSuite";

for (const count of [8, 16])
  for (const order of ["serial", "reverse"] as const)
    test(`checks the remaining ${count} cases in ${order} order without rescanning completed tests`, () => {
      let reads = 0;
      let skipped = 0;
      const done = new Set<number>();
      const cases = Array.from({ length: count }, (_, index) => ({
        type: "test" as const,
        mode: "run" as const,
        get result() {
          reads++;
          return done.has(index) ? { state: "pass" as const } : undefined;
        },
      }));
      const pending = pendingInSuite({
        type: "suite",
        mode: "run",
        tasks: [
          { type: "suite", mode: "skip", get tasks() { skipped++; return cases; } },
          { type: "test", mode: "todo" },
          { type: "suite", mode: "run", tasks: cases.slice(0, count / 2) },
          ...cases.slice(count / 2),
        ],
      });
      for (let i = 0; i < count; i++) {
        const index = order === "serial" ? i : count - 1 - i;
        assert.equal(pending(cases[index]!), i < count - 1);
        done.add(index);
      }
      assert.equal(skipped, 0);
      assert.ok(reads <= 2 * count, `${reads} result reads for ${count} cases`);
    });
