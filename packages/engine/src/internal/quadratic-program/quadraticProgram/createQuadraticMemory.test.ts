import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createQuadraticMemory } from "./createQuadraticMemory";

describe("createQuadraticMemory", () => {
  test("gives address zero and float and integer views of one zeroed buffer", () => {
    const { address, heap } = createQuadraticMemory(8);
    assert.equal(address, 0);
    assert.equal(heap.floats.buffer, heap.integers.buffer);
    assert.deepEqual([...heap.floats], [0]);
    heap.floats[0] = 1.25;
    assert.equal(heap.floats[0], 1.25);
  });

  test("rounds a byte count up to whole float64 slots and addresses the last integer slot", () => {
    const nine = createQuadraticMemory(9).heap;
    assert.equal(nine.floats.byteLength, 16);
    const bytes: Uint8Array = new Uint8Array(nine.floats.buffer);
    bytes[8] = 123;
    assert.equal(bytes[8], 123);
    // 65553 bytes round up to 8195 slots: 65560 bytes, or 16390 integers.
    const large = createQuadraticMemory(65553).heap;
    assert.equal(large.floats.byteLength, 65560);
    large.integers[16389] = 12345;
    assert.equal(large.integers[16389], 12345);
  });

  test("shares no storage between solves, even while earlier views remain", () => {
    const first = createQuadraticMemory(8).heap;
    const other = createQuadraticMemory(8).heap;
    first.floats[0] = 999;
    other.floats[0] = 2.5;
    assert.deepEqual([createQuadraticMemory(8).heap.floats[0], other.floats[0]], [0, 2.5]);
  });

  test("refuses a byte count that is not positive or exceeds 2^32 - 1", () => {
    for (const bytes of [0, -1, 0x100000000])
      assert.throws(() => createQuadraticMemory(bytes), /integer byte count/u);
  });
});
