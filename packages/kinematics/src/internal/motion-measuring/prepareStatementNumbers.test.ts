import type { IAutoMovieResolvedStatement, IAutoMovieStagingAddress } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { prepareStatementNumbers } from "./prepareStatementNumbers";

test("a statement is found by its whole address, and only those of its name are compared", (): void => {
  const [one] = stateBodies({ bodies: [], statements: [] }).staging.statements;
  const addresses: readonly IAutoMovieStagingAddress[] = [
    ...Array.from({ length: 60 }, (_, at) => ({ path: ["walk", `step-${at % 20}`], passes: [Math.floor(at / 20)] })),
    { path: ["step-3"], passes: [] },
    { path: ["run", "step-3"], passes: [1] },
  ];
  let reads: number = 0;
  const statements: readonly IAutoMovieResolvedStatement[] = addresses.map((address) => ({ ...one!, get address() {
    ++reads;
    return address;
  } }));
  const numberAt = prepareStatementNumbers({ statements });
  assert.equal(reads, 0);
  assert.equal(numberAt({ path: ["walk", "step-0"], passes: [0] }), 0);
  reads = 0;
  // Another object with the same names and passes is the same address.
  assert.deepEqual(addresses.map(({ path, passes }) => numberAt({ path: [...path], passes: [...passes] })), [...addresses.keys()]);
  assert.ok(reads <= 5 * addresses.length, `${reads} comparisons for ${addresses.length} addresses`);
  for (const unknown of [{ path: ["walk", "step-3"], passes: [3] }, { path: ["walk", "step-3"], passes: [] }, { path: ["walk"], passes: [0] }])
    assert.equal(numberAt(unknown), -1);
});

test("the same statement in every pass is indexed once, including names containing separators", (): void => {
  const [one] = stateBodies({ bodies: [], statements: [] }).staging.statements;
  for (const count of [32, 64]) {
    let reads: number = 0;
    const statements = Array.from({ length: count }, (_, i) => ({
      ...one!,
      get address() {
        ++reads;
        return { path: ["a/b", "step"], passes: [i % (count - 1)] };
      },
    }));
    const numberAt = prepareStatementNumbers({ statements });
    for (let i = count - 2; i >= 0; --i) {
      assert.equal(numberAt({ path: ["a/b", "step"], passes: [i] }), i);
      assert.equal(numberAt({ path: ["a", "b", "step"], passes: [i] }), -1);
    }
    assert.equal(reads, count);
  }
});
