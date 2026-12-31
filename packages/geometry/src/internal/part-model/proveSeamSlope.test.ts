import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISeamSlopeMiss } from "./ISeamSlopeMiss";
import { proveSeamSlope } from "./proveSeamSlope";

type Pieces = Parameters<typeof proveSeamSlope>[0];

const PIECES: Pieces = [
  { span: 0, a: [0, 0.5], b: [0, 0.5] },
  { span: 3, a: [0.5, 1], b: [1, 0.5] },
];

test("pieces that their bounds hold are read once each and nothing is missed", (): void => {
  const read: number[] = [];
  const miss: ISeamSlopeMiss | null = proveSeamSlope(PIECES, ([from]) => {
    read.push(from);
    return true;
  }, () => assert.fail("no place is asked"), 1);
  assert.equal(miss, null);
  assert.deepEqual(read, [0, 0.5]);
});

test("an open piece is halved in order until a place of it exceeds the limit", (): void => {
  const asked: (readonly [number, number])[] = [];
  const miss: ISeamSlopeMiss | null = proveSeamSlope(
    PIECES,
    ([from]) => from < 0.5,
    (a, b) => {
      asked.push([(a[0] + a[1]) / 2, (b[0] + b[1]) / 2]);
      return asked.length === 3 ? 2 : 0.5;
    },
    1,
  );
  assert.deepEqual(miss, { span: 3, angle: 2, flat: false });
  // The middle of the piece, then of its first half and of that half's first half. The peer runs back.
  assert.deepEqual(asked, [[0.75, 0.75], [0.625, 0.875], [0.5625, 0.9375]]);
});

test("a piece that the halvings cannot settle stays unproven and is no excess", (): void => {
  let reads: number = 0;
  const miss: ISeamSlopeMiss | null = proveSeamSlope(PIECES, () => {
    ++reads;
    return false;
  }, () => 1, 1);
  assert.deepEqual(miss, { span: 0, angle: null, flat: false });
  assert.ok(reads <= 2 * 4096 + 1, `${reads} bounds`);
});

test("a place without a tangent plane is told apart from an excess", (): void => {
  assert.deepEqual(proveSeamSlope(PIECES, () => false, () => null, 1), { span: 0, angle: null, flat: true });
});
