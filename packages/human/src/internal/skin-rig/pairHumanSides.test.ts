import assert from "node:assert/strict";
import { test } from "vitest";

import { applyHumanFaceGains } from "./applyHumanFaceGains";
import { matchHumanShapes } from "./matchHumanShapes";
import { pairHumanSides } from "./pairHumanSides";
import { reflectHumanShape } from "./reflectHumanShape";

// Two squares beside the median plane, which they share: 0 and 1 on it, 2 and 3 on the right, 4 and 5 on the left.
const POSITIONS: readonly number[] = [
  0.1, 0, 0, 0.1, 1, 0,
  0.1, 0, 0.7, 0.1, 1, 0.7,
  0.1, 1, -0.7, 0.1, 0, -0.7,
];
const RIGHT: readonly number[] = [0, 2, 3, 0, 3, 1];
const LEFT: readonly number[] = [0, 4, 5, 0, 1, 4];

test("two vertices are a pair when their places and the faces round them are reflections", (): void => {
  assert.deepEqual([...pairHumanSides(POSITIONS, [...RIGHT, ...LEFT])], [0, 1, 5, 4, 3, 2]);
  // The left square is cut along its other diagonal, which leaves none of its corners a pair.
  assert.deepEqual([...pairHumanSides(POSITIONS, [...RIGHT, 0, 1, 5, 1, 4, 5])], [0, 1, -1, -1, -1, -1]);
  // Two vertices at one place leave open which of them is the pair.
  assert.deepEqual([...pairHumanSides([...POSITIONS, 0.1, 0, -0.7], [...RIGHT, ...LEFT])], [0, 1, -1, 4, 3, -1, -1]);
});

test("a shape is reflected by rising vertex and matches its reflection alone", (): void => {
  const partners: Int32Array = Int32Array.of(0, 1, 5, 4, 3, 2);
  const shape = { indices: [2, 3], positions: [1, 2, 3, 4, 5, 6], normals: [0, 0, 1, 0, 1, 0] };
  const across = reflectHumanShape(shape, partners)!;
  assert.deepEqual(across, { indices: [4, 5], positions: [4, 5, -6, 1, 2, -3], normals: [0, 1, -0, 0, 0, -1] });
  assert.equal(reflectHumanShape(shape, Int32Array.of(0, 1, -1, 4, 3, -1)), undefined);

  assert.ok(matchHumanShapes(shape, across, partners, 0.1));
  // A row that one side alone stores may hold twice what is dropped, and no more.
  const lone = (shift: number) => ({ indices: [...across.indices, 0], positions: [...across.positions, 0, shift, 0] });
  assert.ok(matchHumanShapes(shape, lone(0.19), partners, 0.1));
  assert.ok(!matchHumanShapes(shape, lone(0.21), partners, 0.1));
  assert.ok(!matchHumanShapes(shape, { ...across, positions: [4, 5, -6, 1, 2, 3] }, partners, 0.1));
});

for (const count of [16, 32]) {
  test(`Prove reflected face winding and multiplicity before sharing normals on ${count} rows`, (): void => {
    const positions = [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, -1, 1, 0, -1, 0, 1, -1];
    const right = Array.from({ length: count }, () => [0, 1, 2]).flat();
    const left = Array.from({ length: count }, () => [5, 4, 3]).flat();
    const valid = pairHumanSides(positions, [...right, ...left]);
    assert.deepEqual([...valid], [3, 4, 5, 0, 1, 2]);
    const mismatch = pairHumanSides(positions, [...right, ...left.slice(3), 3, 4, 5]);
    const absent = pairHumanSides(positions, [...right, ...left.slice(3)]);
    const shifts = [
      { name: "eyeBlinkRight", indices: [0], positions: [0, 1, 0], normals: [0, 0, 1] },
      { name: "eyeBlinkLeft", indices: [3], positions: [0, 1, 0], normals: [0, 1, 0] },
    ];
    applyHumanFaceGains(shifts, undefined, valid, 1e-4);
    assert.deepEqual({
      wrongWinding: [...mismatch], missingFace: [...absent], normal: shifts[1]!.normals,
    }, {
      wrongWinding: Array(6).fill(-1), missingFace: Array(6).fill(-1), normal: [0, 1, 0],
    });
  });

  test(`Prove reflected face winding and multiplicity before sharing normals at ${count} coincident sites`, (): void => {
    let reads: number = 0;
    const positions = new Array<number>(3 * count);
    for (let i: number = 0; i < positions.length; ++i)
      Object.defineProperty(positions, i, { get(): number {
        ++reads;
        return i % 2 ? -0 : 0;
      } });
    assert.ok(pairHumanSides(positions, []).every((v) => v === -1));
    assert.ok(reads > 0 && reads <= 6 * count, `${reads} coordinate reads for ${count} vertices`);
  });
}

test.each([16, 32])("Prove reflected face winding and multiplicity before sharing normals with %d triangles after a site edit", (count): void => {
  // Two median vertices bound a seam. Moving just the fourth vertex
  // removes the only candidate pair, leaving the seam unchanged.
  const positions = [0, 0, -0, 0, 1, 0, 1, 0, 1, 2, 0, -1];
  const corners = Array.from({ length: count / 2 }, () => [0, 1, 2, 1, 0, 3]).flat();
  let lengths = 0;
  let reads = 0;
  const indices: ArrayLike<number> = {
    get length(): number {
      ++lengths;
      return corners.length;
    },
  };
  corners.forEach((vertex, i) => Object.defineProperty(indices, i, {
    get(): number {
      ++reads;
      return vertex;
    },
  }));
  const check = (expected: number[]): readonly [boolean, number] => {
    lengths = 0;
    reads = 0;
    const found = pairHumanSides(positions, indices);
    assert.deepEqual([...found], expected);
    assert.equal(found.byteLength, expected.length * Int32Array.BYTES_PER_ELEMENT);
    return [lengths > 0, reads];
  };

  const cold = check([0, 1, -1, -1]);
  const repeated = check([0, 1, -1, -1]);
  positions[9] = 1;
  const paired = check([0, 1, 3, 2]);
  positions.push(1, 0, -1);
  const ambiguous = check([0, 1, -1, -1, -1]);
  positions.length = 12;
  positions[9] = 2;
  const undone = check([0, 1, -1, -1]);
  // Only the reflected pair needs three links per face and its two
  // opposite corners. Even the link buffer size is unused otherwise.
  assert.ok(paired[0] && paired[1] > 0 && paired[1] <= 5 * count, `${paired[1]} corner reads for ${count} triangles`);
  assert.deepEqual({ cold, repeated, ambiguous, undone }, {
    cold: [false, 0], repeated: [false, 0], ambiguous: [false, 0], undone: [false, 0],
  });
});
