import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISubdivisionRowWriter } from "./ISubdivisionRowWriter";
import { identitySubdivisionStencils } from "./identitySubdivisionStencils";
import { prepareSubdivisionRowWriter } from "./prepareSubdivisionRowWriter";

test("sums scaled rows by column, leaves out what cancels and grows beyond its first room", (): void => {
  const count: number = 50;
  const table = identitySubdivisionStencils(count);
  const writer: ISubdivisionRowWriter = prepareSubdivisionRowWriter(3, count, 0);
  writer.add(table, 4, 0.5);
  writer.add(table, 2, 1);
  writer.add(table, 4, 0.25);
  writer.add(table, 1, 0);
  writer.end();
  writer.add(table, 3, 1);
  writer.add(table, 3, -1);
  writer.end();
  for (let i: number = 0; i < count; ++i) writer.add(table, i, i + 1);
  writer.end();
  const { offsets, indices, weights } = writer.rows();
  assert.deepEqual([...offsets], [0, 2, 2, 2 + count]);
  assert.deepEqual([...indices.slice(0, 2)], [4, 2]);
  assert.deepEqual([...weights.slice(0, 2)], [0.75, 1]);
  assert.deepEqual([...weights.slice(2)], Array.from({ length: count }, (_, i) => i + 1));
});
