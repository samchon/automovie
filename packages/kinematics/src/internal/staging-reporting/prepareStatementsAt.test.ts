import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../test/playStated";
import { prepareStatementsAt } from "./prepareStatementsAt";

test("active statements keep staging order through closed edges, cuts and reverse queries", () => {
  for (const size of [32, 64]) {
    const { staging, schedule } = playStated({
      end: size, bodies: [], statements: [],
      instants: Object.fromEntries(Array.from({ length: size - 1 }, (_, i) => ["at" + i, i + 1])),
    });
    const moments = staging.statements.map(({ from }) => from)
      .sort((a, b) => schedule.seconds[a]! - schedule.seconds[b]!);
    let reads = 0;
    const spans = moments.map((_, i) => {
      const start = size - i;
      const end = i % 3 === 0 ? start : i % 3 === 1 ? start + 1 : size;
      return { start, end, cut: i % 4 === 0 ? size / 2 : null };
    });
    const statements = spans.map(({ start, end, cut }, i) => ({
      ...staging.statements[i]!,
      get from() {
        ++reads;
        return moments[start]!;
      },
      to: moments[end]!,
      cuts: cut === null ? new Int32Array() : Int32Array.of(moments[cut]!),
    }));
    const at = prepareStatementsAt({ staging: { ...staging, statements }, schedule });
    assert.equal(reads, 0);
    for (let second = size + 1; second >= -1; second -= 0.5) {
      const present = at(second);
      assert.equal(at(second), present);
      assert.deepEqual(present.map(({ number }) => number), spans.flatMap(({ start, end, cut }, i) =>
        (cut === null || cut > start && second <= cut) && start <= second && second <= end ? [i] : []));
    }
    assert.equal(reads, statements.length);
  }
});
