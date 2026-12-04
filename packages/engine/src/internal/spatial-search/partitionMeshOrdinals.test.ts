import { assert, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { partitionMeshOrdinals } from "./partitionMeshOrdinals";

test("selection partitions a large subrange around its requested rank", () => {
  const length: number = 703;
  const values: number[] = Array.from({ length }, (_, id): number => (31 * id) % length);
  const order: Int32Array = Int32Array.from([-1, -2, ...values, -3]);
  const from: number = 2;
  const rank: number = 229;
  const compare = (a: number, b: number): number => (a % 17) - (b % 17) || a - b;
  const expected: number[] = values.slice().sort(compare);

  partitionMeshOrdinals(order, from + rank, from, from + length - 1, compare);

  assert.deepEqual(Array.from(order.subarray(0, from)), [-1, -2]);
  assert.equal(order[from + length], -3);
  assert.equal(order[from + rank], expected[rank]);
  assert.deepEqual(Array.from(order.subarray(from, from + rank)).sort(compare), expected.slice(0, rank));
  assert.deepEqual(
    Array.from(order.subarray(from + rank + 1, from + length)).sort(compare),
    expected.slice(rank + 1),
  );
});
