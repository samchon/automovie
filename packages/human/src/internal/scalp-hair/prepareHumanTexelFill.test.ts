import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanHairRandom } from "./createHumanHairRandom";
import { prepareHumanTexelFill } from "./prepareHumanTexelFill";

const SIZE: number = 16;

/** The recursion that stood here, which sums the weights again for every field. */
function recursive(field: Float32Array, weights: ArrayLike<number>, size: number): void {
  if (size === 1) {
    field[0]! /= weights[0]! || 1;
    return;
  }
  const half: number = size / 2;
  const [sums, masses]: Float32Array[] = [new Float32Array(half * half), new Float32Array(half * half)];
  const squareOf = (i: number): number => half * (Math.floor(i / size) >> 1) + ((i % size) >> 1);
  field.forEach((value: number, i: number): void => {
    sums![squareOf(i)]! += value;
    masses![squareOf(i)]! += weights[i]!;
  });
  recursive(sums!, masses!, half);
  field.forEach((value: number, i: number): void => {
    const weight: number = weights[i]!;
    field[i] = weight > 0 ? value / weight : sums![squareOf(i)]!;
  });
}

/** Weights that count how often a texel's own is read. */
function counted(weights: Float32Array): { readonly weights: ArrayLike<number>; readonly take: () => number } {
  let reads: number = 0;
  return {
    weights: new Proxy([...weights], {
      get: (target, key, receiver): unknown => {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver) as unknown;
      },
    }),
    take: (): number => {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

test("fields of one weight fill as the recursion fills them, and read that weight once", (): void => {
  const random = createHumanHairRandom(3);
  const own: Float32Array = Float32Array.from({ length: SIZE * SIZE }, (): number => random.next() < 0.1 ? random.next() : 0);
  const fields: Float32Array[] = Array.from({ length: 3 }, (): Float32Array => own.map((weight) => weight * (2 * random.next() - 1)));
  const { weights, take } = counted(own);

  const fill = prepareHumanTexelFill(weights, SIZE);
  const filled: Float32Array[] = fields.map((field) => field.slice());
  filled.forEach(fill);
  assert.equal(take(), SIZE * SIZE);

  // The control: the recursion reads every weight twice for each field.
  const expected: Float32Array[] = fields.map((field) => field.slice());
  for (const field of expected) recursive(field, weights, SIZE);
  assert.equal(take(), 2 * fields.length * SIZE * SIZE);
  assert.deepEqual(filled, expected);
});

test("an image without weight stays empty, and a lone texel fills all of it", (): void => {
  const none: Float32Array = new Float32Array(16);
  prepareHumanTexelFill(new Float32Array(16), 4)(none);
  assert.ok(none.every((value) => value === 0));
  const field: Float32Array = new Float32Array(16);
  const weights: Float32Array = new Float32Array(16);
  [field[6], weights[6]] = [3, 2];
  prepareHumanTexelFill(weights, 4)(field);
  assert.ok(field.every((value) => value === 1.5));
});
