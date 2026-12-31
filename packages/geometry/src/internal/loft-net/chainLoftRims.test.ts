import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftSkinNet } from "./ILoftSkinNet";
import { chainLoftRims } from "./chainLoftRims";
import { completeLoftRims } from "./completeLoftRims";

/** Vertices round a tube of four rows. */
const ROUND: number = 8;
const INDICES: Uint32Array = Uint32Array.from(Array.from({ length: 3 * ROUND }, (_, i) => {
  const [row, column]: [number, number] = [Math.floor(i / ROUND), i % ROUND];
  const at = (r: number, c: number): number => r * ROUND + c % ROUND;
  const [a, b, c, d] = [at(row, column), at(row + 1, column), at(row + 1, column + 1), at(row, column + 1)];
  return [a, b, c, a, c, d];
}).flat());

/** The crossings of the tube, out of their order. The first owner comes out of the others, which do not come out of each other. */
function cross(owners: Int32Array): readonly ILoftSkinNet.ICrossing[] {
  const found: number[][] = [];
  for (let f: number = 0; f < INDICES.length; f += 3) {
    const face: number[] = Array.from(INDICES.subarray(f, f + 3));
    if (new Set(face.map((id) => owners[id])).size === 3) found.push(face);
    face.forEach((one, i) => {
      const other: number = face[(i + 1) % 3]!;
      if (one < other && owners[one] !== owners[other]) found.push([one, other]);
    });
  }
  return found.sort((a, b) => a.join() < b.join() ? -1 : 1).map((vertices) => {
    const parts: number[] = [...new Set(vertices.map((id) => owners[id]!))].sort((a, b) => a - b);
    return {
      vertices, meets: true, lift: 0, on: parts.map((part) => ({ part, station: 0, turn: 0 })),
      comes: parts.length === 2 && parts[0] === 0 ? { which: 0, ahead: 1, side: 1 } : null,
    };
  });
}

/** Every two that follow each other lie on one face. */
const isChained = (crossings: readonly ILoftSkinNet.ICrossing[], order: readonly number[]): boolean => order.slice(1).every((one, i) => {
  const ids: ReadonlySet<number> = new Set([...crossings[one]!.vertices, ...crossings[order[i]!]!.vertices]);
  return ids.size === 3 && Array.from({ length: INDICES.length / 3 }, (_, f) => INDICES.subarray(3 * f, 3 * f + 3)).some((face) => face.every((id) => ids.has(id)));
});

test("the crossings round a tube are one closed rim", (): void => {
  const owners: Int32Array = Int32Array.from({ length: 4 * ROUND }, (_, id) => (id < 2 * ROUND ? 0 : 1));
  const crossings = cross(owners);
  const [rim, ...others] = chainLoftRims(INDICES, owners, crossings);
  assert.equal(others.length, 0);
  assert.equal(rim!.closed, true);
  // Each of the quads between both rows has its side and its diagonal across.
  assert.equal(new Set(rim!.order).size, 2 * ROUND);
  assert.ok(isChained(crossings, [...rim!.order, rim!.order[0]!]));
});

test("a rim ends where a third part begins, with the crossing of the three", (): void => {
  const owners: Int32Array = Int32Array.from({ length: 4 * ROUND }, (_, id) => (id < 2 * ROUND ? 0 : id % ROUND < 3 ? 1 : 2));
  const crossings = cross(owners);
  const rims = chainLoftRims(INDICES, owners, crossings);
  assert.equal(rims.length, 2);
  for (const { order, closed } of rims) {
    assert.equal(closed, false);
    assert.deepEqual(order.map((i) => crossings[i]!.vertices.length), [3, ...order.slice(2).map(() => 2), 3]);
    assert.ok(isChained(crossings, order.slice(1, -1)));
  }
  // Both rims hold every crossing with the first part once.
  assert.equal(rims.reduce((sum, { order }) => sum + order.length - 2, 0), 2 * ROUND);
});

test("the two sides of a partly measured join slide together without releasing other rims", () => {
  const owners = Int32Array.from({ length: 4 * ROUND }, (_, i) => i < 2 * ROUND ? 0 : i % ROUND < 3 ? 1 : 2);
  const crossings = cross(owners);
  const rims = chainLoftRims(INDICES, owners, crossings);
  assert.equal(completeLoftRims(rims, crossings), rims);
  const [one, other] = rims;
  const edge = crossings[one!.order[1]!]!;
  // An unmeasured continuation of the first pair, even in reverse order.
  const more = { ...edge, on: [...edge.on].reverse() };
  const partial = [...crossings, more];
  assert.deepEqual(completeLoftRims(rims, partial), [other]);
  const loop = { ...one!, closed: true };
  assert.deepEqual(completeLoftRims([loop, other!], partial), [loop, other]);
  assert.equal(completeLoftRims(rims, [...crossings, { ...more, comes: null }]), rims);
});

test("skips same-owner interior triangles with one owner read per corner", (): void => {
  const owners: Int32Array = Int32Array.from({ length: 4 * ROUND }, (_, id) => (id < 2 * ROUND ? 0 : 1));
  const crossings = cross(owners);
  let ownerReads: number = 0;
  const countedOwners = new Proxy(owners, {
    get(target, key): unknown {
      if (typeof key === "string" && Number.isInteger(Number(key))) ++ownerReads;
      return Reflect.get(target, key, target);
    },
  });
  const rims = chainLoftRims(INDICES, countedOwners, crossings);
  const plain = chainLoftRims(INDICES, owners, crossings);
  assert.deepEqual(rims, plain);
  // Each triangle should read its 3 corner owners once (indices.length = 144 reads), not 6 times per triangle (288 reads).
  assert.ok(ownerReads <= INDICES.length, `expected <= ${INDICES.length} owner reads, got ${ownerReads}`);
});
