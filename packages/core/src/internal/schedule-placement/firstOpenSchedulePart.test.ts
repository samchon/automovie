import assert from "node:assert/strict";
import { test } from "vitest";

import { firstOpenSchedulePart } from "./firstOpenSchedulePart";

test("horizons read open siblings once, stopping at the first pending part", (): void => {
  const reads: number[] = [];
  let pending: number = -1;
  const parts: IPart[] = [0, 1, 2].map(
    (index: number): IPart => ({
      get status(): IPart["status"] {
        reads.push(index);
        return index === pending ? "pending" : "placing";
      },
    }),
  );
  const siblings: Set<IPart> = new Set(parts);
  assert.equal(firstOpenSchedulePart(siblings, true), parts[0]);
  assert.deepEqual(reads, [0, 1, 2]);
  reads.length = 0;
  assert.equal(firstOpenSchedulePart(siblings), undefined);
  assert.deepEqual(reads, [0, 1, 2]);
  reads.length = 0;
  pending = 1;
  assert.equal(firstOpenSchedulePart(siblings, true), parts[1]);
  assert.deepEqual(reads, [0, 1]);
});

interface IPart {
  status: "pending" | "placing";
}
