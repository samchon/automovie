import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { indexContacts } from "./indexContacts";

describe("Contact interval index correctness and disjoint work bounds", (): void => {
  test.each([16, 32])("returns exact overlapping IDs in insertion order across %i disjoint and spanning intervals", (count): void => {
    const endpoints: number[] = [];
    for (let i = 0; i < count; ++i) endpoints.push(2 * i, 2 * i + 1);
    for (let i = 0; i < count; ++i) endpoints.push(2 * count + 2 * i, 2 * count + 2 * i + 1);
    endpoints.push(0, 4 * count);

    const index = indexContacts(endpoints, 2 * count + 1);
    for (let i = 0; i < count; ++i) index.insert(i, 2 * i, 2 * i + 1);

    // Disjoint open queries return zero hits even as each open row is dynamically inserted.
    let totalDisjointHits = 0;
    for (let i = 0; i < count; ++i) {
      const from = 2 * count + 2 * i;
      const to = from + 1;
      const hits = index.query(from, to);
      totalDisjointHits += hits.length;
      assert.deepEqual(hits, []);
      index.insert(count + i, from, to);
    }
    assert.equal(totalDisjointHits, 0);

    // Positive control: inserting one spanning interval [0, 4*count] matches every open query
    // together with the previously inserted self interval in strict insertion order.
    const spanId = 2 * count;
    index.insert(spanId, 0, 4 * count);
    for (let i = 0; i < count; ++i) {
      const from = 2 * count + 2 * i;
      const to = from + 1;
      assert.deepEqual(index.query(from, to), [count + i, spanId]);
    }
  });

  test("preserves open-span, touching, interior-point and identical-point semantics with no duplicates", (): void => {
    const index = indexContacts([0, 1, 2, 3, 4, 5, 6], 4);
    index.insert(0, 1, 3); // open span (1, 3)
    index.insert(1, 5, 5); // point [5, 5]
    index.insert(2, 0, 6); // wide span covering multiple tree nodes

    // Touching endpoints [0, 1] and [3, 4] overlap only wide span 2, never (1, 3).
    assert.deepEqual(index.query(0, 1), [2]);
    assert.deepEqual(index.query(3, 4), [2]);
    // Point at boundary [1, 1] overlaps only wide span 2 (1 is interior to (0, 6), boundary of (1, 3)).
    assert.deepEqual(index.query(1, 1), [2]);
    // Point inside (1, 3) at [2, 2] overlaps 0 and 2 in insertion order without duplicates.
    assert.deepEqual(index.query(2, 2), [0, 2]);
    // Identical point [5, 5] overlaps point 1 and wide span 2.
    assert.deepEqual(index.query(5, 5), [1, 2]);
    // Span [4, 6] containing point 5 overlaps point 1 and wide span 2.
    assert.deepEqual(index.query(4, 6), [1, 2]);
    // Span [5, 6] touching point 5 overlaps only wide span 2.
    assert.deepEqual(index.query(5, 6), [2]);
    // Degenerate inverted query returns empty.
    assert.deepEqual(index.query(4, 2), []);
  });
});
