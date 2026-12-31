import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FORM_SAMPLE_LIMIT } from "../part-model/FORM_SAMPLE_LIMIT";
import { prepareShapeReads } from "./prepareShapeReads";

const ball = (id: string, radius: number): IAutoMoviePhysicalShape =>
  ({ kind: "sphere", id, material: "wood", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });

/** Arrays of two solids each, and a reader that writes down each solid it is asked about. */
function setup(count: number): {
  readonly arrays: readonly (readonly IAutoMoviePhysicalShape[])[];
  readonly read: ReturnType<typeof prepareShapeReads<string>>;
  readonly heard: string[];
} {
  const heard: string[] = [];
  return {
    arrays: Array.from({ length: count }, (_, i) => [ball(`${i}a`, 1), ball(`${i}b`, 2)]),
    heard,
    read: prepareShapeReads((shape) => {
      heard.push(shape.id);
      return `read ${shape.id}`;
    }),
  };
}

test("a part keeps what was read of the arrays that a changing form keeps and of the one at rest", (): void => {
  const { arrays, read, heard } = setup(FORM_SAMPLE_LIMIT + 1);
  for (const round of [1, 2, 3])
    for (const [i, shapes] of arrays.entries())
      assert.deepEqual(read(0, shapes), [`read ${i}a`, `read ${i}b`], `${round}`);
  // Reading for every question would take three times as many.
  assert.equal(heard.length, 2 * arrays.length);
  assert.equal(read(0, arrays[0]!), read(0, arrays[0]!));
});

test("the array that was not asked for longest goes first, and other parts keep theirs", (): void => {
  const { arrays, read, heard } = setup(FORM_SAMPLE_LIMIT + 2);
  const [rest, second] = arrays;
  read(1, second!);
  for (const shapes of arrays.slice(0, -1)) read(0, shapes);
  // The one at rest is asked again, so the second is now the oldest.
  read(0, rest!);
  heard.length = 0;
  read(0, arrays.at(-1)!);
  assert.deepEqual(heard, [`${arrays.length - 1}a`, `${arrays.length - 1}b`]);
  read(0, rest!);
  read(1, second!);
  assert.equal(heard.length, 2);
  assert.deepEqual(read(0, second!), ["read 1a", "read 1b"]);
  assert.deepEqual(heard.slice(2), ["1a", "1b"]);
});

test("an edited array is read afresh, its return is not, and both equal a fresh reader", (): void => {
  const { read, heard } = setup(0);
  const first: readonly IAutoMoviePhysicalShape[] = [ball("a", 1), ball("b", 1)];
  const edited: readonly IAutoMoviePhysicalShape[] = [first[0]!, ball("c", 3)];
  for (const [shapes, asked] of [[first, 2], [edited, 4], [first, 4], [edited, 4]] as const) {
    assert.deepEqual(read(0, shapes), setup(0).read(0, shapes));
    assert.equal(heard.length, asked);
  }
});
