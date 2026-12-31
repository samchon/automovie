import assert from "node:assert/strict";
import { test } from "vitest";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import type { ISparseLdlPart } from "./ISparseLdlPart";
import { prepareSparseLdl } from "./prepareSparseLdl";
import { solveSparseLdl } from "./solveSparseLdl";
import { solveSparseLdlParts } from "./solveSparseLdlParts";
import { splitSparseLdl } from "./splitSparseLdl";

test("uncoupled blocks answer as the whole factor does and leave an unloaded block unread", () => {
  // Two grounded paths whose rows are interleaved: even rows and odd rows.
  const n = 12;
  const edges: IQuadraticEdge[] = Array.from({ length: n - 2 }, (_, row) => ({ row, column: row + 2, value: -(1 + (row % 3)) }));
  const diagonal = new Float64Array(n).fill(1);
  for (const { row, column, value } of edges) {
    diagonal[row]! -= value;
    diagonal[column]! -= value;
  }
  const factor = prepareSparseLdl(diagonal, edges)!;
  const parts: ISparseLdlPart[] = splitSparseLdl(factor)!;
  assert.equal(parts.length, 2);
  assert.deepEqual(
    parts.map(({ members }) => [...members].sort((a, b) => a - b)).sort((a, b) => a[0]! - b[0]!),
    [[0, 2, 4, 6, 8, 10], [1, 3, 5, 7, 9, 11]],
  );

  // Three channels: the even block, the odd block and both.
  const load = new Float64Array(3 * n);
  load[3 * 4] = 3;
  load[3 * 5 + 1] = 5;
  load[3 * 6 + 2] = 7;
  load[3 * 7 + 2] = 11;
  const whole = solveSparseLdl(factor, load, 3);
  solveSparseLdlParts(parts, load, 3).forEach((value, at) => assert.ok(value === whole[at], `${value} at ${at}`));

  let reads = 0;
  const counted: ISparseLdlPart[] = parts.map((part) => part.members.includes(1)
    ? { ...part, factor: { ...part.factor, values: new Proxy(part.factor.values, {
      get(target, key): unknown {
        if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    }) } }
    : part);
  const even = new Float64Array(n);
  even[4] = 3;
  const answer = solveSparseLdlParts(counted, even, 1);
  assert.equal(reads, 0);
  for (let row = 1; row < n; row += 2) assert.equal(answer[row], 0);
  assert.ok(answer[4]! > 0);
});

test("a factor of one coupled block is not split", () => {
  const factor = prepareSparseLdl(Float64Array.of(2, 2), [{ row: 0, column: 1, value: -1 }])!;
  assert.equal(splitSparseLdl(factor), null);
});
