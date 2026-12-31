import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanSeams } from "./readHumanSeams";

/** A band of faces round a tube, from a ring of `columns` vertices to the next ring. */
const band = (start: number, columns: number): number[] => Array.from({ length: columns }, (_, i) => {
  const next = (i + 1) % columns;
  const [a, b, c, d] = [start + i, start + next, start + columns + i, start + columns + next];
  return [a, b, c, b, d, c];
}).flat();

test("a second contact of a joined pair adds a seam that the owner pair alone hides", () => {
  const ring = [1, 1, 1, 1, 0, 0, 0, 0];
  const parts = ["trunk", "arm"];
  const once = readHumanSeams({ indices: Uint32Array.from(band(0, 4)), owners: Int32Array.from(ring), parts });
  const twice = readHumanSeams({
    indices: Uint32Array.from([...band(0, 4), ...band(8, 4)]), owners: Int32Array.from([...ring, ...ring]), parts,
  });
  assert.deepEqual([once.pairs, twice.pairs], [[["trunk", "arm"]], [["trunk", "arm"]]]);
  assert.deepEqual([once.between("arm", "trunk"), twice.between("arm", "trunk")], [1, 2]);
});

test("a face between three parts belongs to each of its seams and separate parts have none", () => {
  const seams = readHumanSeams({
    indices: Uint32Array.of(0, 1, 2, 3, 4, 5), owners: Int32Array.of(2, 0, 1, 3, 3, 3), parts: ["foot", "toe", "nail", "leg"],
  });
  assert.deepEqual(seams.pairs, [["foot", "toe"], ["foot", "nail"], ["toe", "nail"]]);
  for (const [one, other] of seams.pairs) assert.equal(seams.between(one, other), 1);
  assert.equal(seams.between("leg", "foot"), 0);
});

test("faces that touch in one corner alone form two seams", () => {
  const seams = readHumanSeams({
    indices: Uint32Array.of(0, 1, 2, 0, 3, 4), owners: Int32Array.of(0, 1, 1, 1, 1), parts: ["ring", "pinky"],
  });
  assert.equal(seams.between("ring", "pinky"), 2);
});

test("only a shared edge that crosses the two owners continues their seam", () => {
  const indices = Uint32Array.of(0, 1, 2, 3, 2, 1);
  const parts = ["trunk", "leg", "leg.right"];
  const back = readHumanSeams({ indices, owners: Int32Array.of(0, 1, 1, 0), parts });
  assert.equal(back.between("trunk", "leg"), 2);
  const across = readHumanSeams({ indices, owners: Int32Array.of(0, 1, 0, 1), parts });
  assert.equal(across.between("trunk", "leg"), 1);
  // At a pair of triple junctions only the seam on the common edge continues.
  const triple = readHumanSeams({ indices, owners: Int32Array.of(0, 1, 2, 0), parts });
  assert.deepEqual(triple.pairs.map(([a, b]) => triple.between(a, b)), [2, 2, 1]);
});
