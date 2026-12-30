import { AutoMovieGeometryMath, AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFoldSheet } from "../test/skin-rig/createHumanFoldSheet";
import type { IHumanSkinOpening } from "./IHumanSkinOpening";
import { prepareHumanSkinOpening } from "./prepareHumanSkinOpening";

type Sheet = ReturnType<typeof createHumanFoldSheet>;
type Press = ReturnType<Sheet["press"]>;

const SHEET: Sheet = createHumanFoldSheet();
const COUNT: number = SHEET.positions.length / 3;
const EVERY: Uint8Array = new Uint8Array(COUNT).fill(1);
const NONE: Uint8Array = new Uint8Array(COUNT);

function posed(...presses: readonly Press[]): number[] {
  const skin: number[] = [...SHEET.positions];
  for (const { indices, positions } of presses)
    indices.forEach((v: number, row: number): void => {
      for (let axis: number = 0; axis < 3; ++axis) skin[3 * v + axis]! += positions[3 * row + axis]!;
    });
  return skin;
}

/** The least share of its area that a triangle keeps. */
function least(skin: ArrayLike<number>): number {
  let share: number = Infinity;
  for (let t: number = 0; t < SHEET.indices.length; t += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * SHEET.indices[t + k]!);
    const up: number =
      (skin[b! + 2]! - skin[a! + 2]!) * (skin[c!]! - skin[a!]!) -
      (skin[b!]! - skin[a!]!) * (skin[c! + 2]! - skin[a! + 2]!);
    share = Math.min(share, up / 1e-6);
  }
  return share;
}

describe("prepareHumanSkinOpening", (): void => {
  const first: Press = SHEET.press(1, 0.7);
  const second: Press = SHEET.press(-1, 0.6);
  const parts: IHumanSkinOpening.IPair = [posed(first), posed(second)];
  const mixed: number[] = posed(first, second);

  function prepare(input: { seen?: Uint8Array; held?: Uint8Array } = {}): IHumanSkinOpening {
    return prepareHumanSkinOpening({ ...SHEET, seen: EVERY, held: NONE, ...input });
  }

  test("normal fans retain hidden and sliver faces in mesh order without rereading topology", (): void => {
    const indices: number[] = [3, 0, 3, 0, 1, 2, 1, 4, 2, 0, 2, 5];
    let reads: number = 0;
    const opening: IHumanSkinOpening = prepareHumanSkinOpening({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 1, 1, 0, -1, 0, 0],
      indices: new Proxy(indices, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
      seen: new Uint8Array([1, 1, 1, 1, 0, 1]),
      held: new Uint8Array(6),
    });
    assert.equal(opening.faceCount, 3);
    for (const moved of [[2, 0, 2], [], [3], [1], [0, 2]]) {
      assert.deepEqual(opening.surround(moved), AutoMovieGeometryMeshInspectionOperations.spreadMeshVertices(indices, moved));
      assert.deepEqual([...opening.facesOf(moved)], [0, 2].filter((face) =>
        indices.slice(3 * (face + 1), 3 * (face + 2)).some((v) => moved.includes(v))));
    }
    assert.equal(reads, indices.length);
  });

  test("reads the area that two presses turn over and neither does alone", (): void => {
    const opening: IHumanSkinOpening = prepare();
    const faces: Int32Array = opening.faces(EVERY);
    assert.ok(least(parts[0]) > 0 && least(parts[1]) > 0 && least(mixed) < 0);
    // One column of the sheet over its ten rows.
    for (const skin of [mixed, null])
      assert.ok(Math.abs(opening.turned(skin, parts, faces) - 1e-5) < 1e-12);
    // A part that turns the skin itself is no matter of the mixture.
    assert.equal(opening.turned(mixed, [mixed, parts[1]], faces), 0);
  });

  test("streams common face bits through the threshold before full inspection", (): void => {
    const opening: IHumanSkinOpening = prepare();
    const faces: Int32Array = opening.faces(EVERY);
    const words: Map<number, number> = new Map();
    for (const t of faces) {
      const word: number = t >>> 5;
      words.set(word, (words.get(word) ?? 0) | (1 << (t & 31)));
    }
    const inspection = opening.inspectTurned(null, parts, faces);
    const firstFace: number = inspection.triangles[0]!;
    const one: number = opening.turned(null, parts, [firstFace]);
    let visits: number = 0;
    function count<T>(iterator: MapIterator<T>): MapIterator<T> {
      const next = iterator.next.bind(iterator);
      iterator.next = () => {
        const entry = next();
        if (!entry.done) ++visits;
        return entry;
      };
      return iterator;
    }
    class Counted extends Map<number, number> {
      override get(word: number): number | undefined {
        ++visits;
        return super.get(word);
      }
      override has(word: number): boolean {
        ++visits;
        return super.has(word);
      }
      override entries(): MapIterator<[number, number]> { return count(super.entries()); }
      override keys(): MapIterator<number> { return count(super.keys()); }
      override values(): MapIterator<number> { return count(super.values()); }
      override [Symbol.iterator](): MapIterator<[number, number]> { return this.entries(); }
      override forEach(visit: (bits: number, word: number, map: Map<number, number>) => void, that?: unknown): void {
        for (const [word, bits] of this) visit.call(that, bits, word, this);
      }
    }
    const half: number = Math.floor(words.size / 2);
    // Only the last two peers share a word with the first. One shares
    // its sign bit, the other has a different triangle in that word.
    for (const size of [half, 2 * half]) {
      const masks = Array.from({ length: size }, (_, i) =>
        new Counted([[i < size - 2 ? i : 0, i === size - 2 ? 1 : 1 << 31]]));
      visits = 0;
      const hits = opening.indexMasks(masks);
      for (let i: number = 0; i < size; ++i)
        assert.deepEqual([...hits(i, 0)], i === 0 ? [size - 1] : []);
      // One indexing pass and one query pass. Only three unordered
      // pairs of peers in word zero require a mask comparison.
      assert.ok(visits > 0 && visits <= 2 * size + 3, String(visits));
      assert.deepEqual([...hits(size - 1, size - 2)], [0]);

      // Every peer shares the first face. Later words cannot add a peer.
      const dense = Array.from({ length: size }, () => new Counted(words));
      visits = 0;
      const shared = opening.indexMasks(dense);
      assert.ok(visits <= size * words.size);
      visits = 0;
      assert.deepEqual([...shared(size - 1, 0)], []);
      assert.equal(visits, 0);
      const prefix = Math.floor(size / 2);
      const expected = dense.map((_, i) => i).filter((i) => i !== prefix);
      assert.deepEqual([...shared(prefix, prefix)], expected);
      assert.ok(visits <= size, String(visits));
      visits = 0;
      const control = expected.filter((i) => {
        let overlap = false;
        for (const [word, bits] of dense[prefix]!)
          if (bits & dense[i]!.get(word)!) overlap = true;
        return overlap;
      });
      assert.deepEqual(control, expected);
      assert.ok(visits > size);
    }
    visits = 0;
    const counted = new Counted(words);
    assert.ok(opening.turnsTogether(parts, counted, new Counted(words), one));
    // One iteration and one lookup per common word at most, no matter
    // which operand was chosen on a tie. Stop at the first turned face.
    assert.ok(visits > 0 && visits <= 2 * ((firstFace >>> 5) + 1), String(visits));
    assert.ok(opening.turnsTogether(parts, words, words, inspection.area));
    assert.ok(!opening.turnsTogether(parts, words, words, inspection.area + one));
    const signBit = new Map([[0, 1 << 31]]);
    assert.ok(opening.turnsTogether(parts, signBit, words, opening.turned(null, parts, [31])));
    assert.ok(!opening.turnsTogether(parts, signBit, new Map(), 0));
    const sparse = new Counted([[0, 1 << 31], [words.size - 1, 1]]);
    for (const size of [half, 2 * half]) {
      const dense = new Counted([...words].slice(0, size - 1));
      dense.set(words.size - 1, words.get(words.size - 1)!);
      for (const [left, right] of [[sparse, dense], [dense, sparse]] as const) {
        visits = 0;
        assert.ok(!opening.turnsTogether(parts, left, right, inspection.area));
        assert.ok(visits > 0 && visits <= 2 * sparse.size, String(visits));
      }
    }
    assert.deepEqual(opening.inspectTurned(null, parts, faces), inspection);
  });

  test("opens the turned triangles and fades out within its reach", (): void => {
    const opening: IHumanSkinOpening = prepare();
    const shifts: Map<number, AutoMovieVector3Tuple> = opening.open(mixed, parts, opening.faces(EVERY));
    const skin: number[] = [...mixed];
    let farthest: number = 0;
    for (const [v, shift] of shifts) {
      for (let axis: number = 0; axis < 3; ++axis) skin[3 * v + axis]! += shift[axis]!;
      farthest = Math.max(farthest, Math.abs(v % 31 - 15.5));
      const distance: number = AutoMovieGeometryMath.hypot(shift[0]!, shift[1]!, shift[2]!);
      assert.ok(distance < 0.0013, `vertex ${v} moves ${1000 * distance} mm`);
    }
    assert.ok(least(skin) >= 0.05, `${least(skin)}`);
    // The seeds stand half a column beside the gap and reach 12 mm from there.
    assert.ok(farthest > 5 && farthest <= 12.5, `${farthest}`);
  });

  test("leaves held vertices still and hidden triangles uncounted", (): void => {
    const held: Uint8Array = Uint8Array.from(EVERY, (_: number, v: number): number => v % 31 === 15 ? 1 : 0);
    const opening: IHumanSkinOpening = prepare({ held });
    const shifts: Map<number, AutoMovieVector3Tuple> = opening.open(mixed, parts, opening.faces(EVERY));
    assert.ok(shifts.size > 0);
    for (const v of shifts.keys()) assert.notEqual(v % 31, 15);
    assert.equal(prepare({ seen: NONE }).faces(EVERY).length, 0);
    assert.equal(opening.faces(NONE).length, 0);
  });

  test.each([32, 64])("reads each pose coordinate once per triangle for %i signed areas", (n) => {
    const sheet = (width: number) => Array.from({ length: n }, (_, i) => {
      const z = i * 0.01;
      return [0, 0, z, 0, 0, z + 0.001, width, 0, z];
    }).flat();
    const rest = sheet(0.001);
    const indices = Array.from({ length: 3 * n }, (_, v) => v);
    const seen = new Uint8Array(3 * n).fill(1);
    const held = new Uint8Array(3 * n);
    const reads = new Array<number>(4).fill(0);
    const count = (row: number[], slot: number) => new Proxy(row, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[slot]!;
        return Reflect.get(target, key);
      },
    });
    const opening = prepareHumanSkinOpening({ positions: count(rest, 0), indices, seen, held });
    const faces = opening.faces(seen);
    assert.equal(faces.length, n);
    const halves: IHumanSkinOpening.IPair = [count(sheet(0.0004), 1), count(sheet(0.0004), 2)];
    reads.fill(0);
    const actual = opening.inspectTurned(count(sheet(-0.0002), 3), halves, faces);
    assert.deepEqual(actual.triangles, faces);
    assert.ok(Math.abs(actual.area - 0.5e-6 * n) < 1e-15);
    const direct = [...reads];
    reads.fill(0);
    assert.deepEqual(opening.inspectTurned(null, halves, faces), actual);
    assert.ok(direct[0] === 0 && reads[3] === 0 && [...direct, ...reads].every((v) => v <= 9 * n),
      JSON.stringify({ direct, combined: reads }));
  });

  test.each([4, 8])("copies the corners shared by %i folded squares once before relaxation", (n) => {
    const sheet = (span: number): number[] => Array.from({ length: n }, (_, i) => {
      const z = 0.1 * i;
      return [0, 0, z, span, 0, z, span, 0, z + 0.001, 0, 0, z + 0.001];
    }).flat();
    const indices = Array.from({ length: n }, (_, i) => [0, 2, 1, 0, 3, 2].map((v) => 4 * i + v)).flat();
    const seen = new Uint8Array(4 * n).fill(1);
    const input = { positions: sheet(0.001), indices, seen, held: new Uint8Array(4 * n) };
    const opening = prepareHumanSkinOpening(input);
    const faces = opening.faces(seen);
    const halves: IHumanSkinOpening.IPair = [sheet(0.0004), sheet(0.0004)];
    const fold = sheet(-0.0002);
    const { triangles } = opening.inspectTurned(fold, halves, faces);
    assert.equal(triangles.length, 2 * n);
    let reads = 0;
    const measured = new Proxy(fold, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const cold = prepareHumanSkinOpening(input).open(fold, halves, faces, 1);
    const shifts = opening.open(measured, halves, faces, 1, triangles);
    assert.deepEqual(shifts, cold);
    assert.equal(shifts.size, 4 * n);
    assert.ok([...shifts.values()].some((p) => p.some((x) => x !== 0)));
    // One initial copy and at most one update after the single relaxation.
    assert.ok(reads <= 2 * fold.length, String(reads));
  });

  test.each([2, 4])("a zero budget returns the same local support without reading %i supplied poses", (n) => {
    const opening = prepare();
    const faces = opening.faces(EVERY);
    const triangles = opening.inspectTurned(mixed, parts, faces).triangles;
    assert.ok(triangles.length > 0);
    let reads = 0;
    const measured = new Proxy(mixed, {
      get(target, property, receiver) {
        if (typeof property === "string" && /^\d+$/u.test(property)) ++reads;
        return Reflect.get(target, property, receiver);
      },
    });
    const solved = opening.open(measured, parts, faces, 1, triangles);
    assert.ok(reads > 0 && [...solved.values()].some((p) => p.some((x) => x !== 0)));
    reads = 0;
    for (let i = 0; i < n; ++i) {
      const zero = opening.open(measured, parts, faces, 0, triangles);
      assert.deepEqual([...zero.keys()], [...solved.keys()]);
      for (const shift of zero.values()) assert.deepEqual(shift, [0, 0, 0]);
    }
    assert.equal(reads, 0);
  });

  test("honors the explicit iteration budget and returns the best iterate cleanly", (): void => {
    const opening: IHumanSkinOpening = prepare();
    const faces: Int32Array = opening.faces(EVERY);
    const zeroRounds: Map<number, AutoMovieVector3Tuple> = opening.open(mixed, parts, faces, 0);
    for (const shift of zeroRounds.values())
      assert.deepEqual(shift, [0, 0, 0]);
    const oneRound: Map<number, AutoMovieVector3Tuple> = opening.open(mixed, parts, faces, 1);
    const afterOne: number[] = [...mixed];
    for (const [v, shift] of oneRound)
      for (let axis: number = 0; axis < 3; ++axis) afterOne[3 * v + axis]! += shift[axis]!;
    assert.ok(least(afterOne) > least(mixed), "a single bounded round should improve the worst triangle");
    // Locking every vertex except one forces remaining defect, yet still exits within budget.
    const almostAllHeld: Uint8Array = Uint8Array.from(EVERY, (_: number, v: number): number => v === 15 ? 0 : 1);
    const bounded: Map<number, AutoMovieVector3Tuple> = prepare({ held: almostAllHeld }).open(mixed, parts, faces);
    assert.equal(bounded.size, 1);
    assert.ok(bounded.has(15));
  });

  test("walks topology once, emits ascending moved faces from fans without full scans, and reuses one turned enumeration in open", (): void => {
    let indexReads: number = 0;
    const countedIndices: ArrayLike<number> = new Proxy(SHEET.indices, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++indexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const opening: IHumanSkinOpening = prepareHumanSkinOpening({
      positions: SHEET.positions,
      indices: countedIndices,
      seen: EVERY,
      held: NONE,
    });
    // Exactly one topology walk across indices during preparation.
    assert.equal(indexReads, SHEET.indices.length);

    // Fan-based moved-face emission matches ascending brute force with zero extra topology reads.
    const movedVertices: number[] = [0, 15, 31];
    const movedMask: Uint8Array = new Uint8Array(COUNT);
    for (const v of movedVertices) movedMask[v] = 1;
    const expectedFaces: number[] = [];
    for (let t: number = 0; t < SHEET.indices.length; t += 3) {
      const a: number = SHEET.indices[t]!;
      const b: number = SHEET.indices[t + 1]!;
      const c: number = SHEET.indices[t + 2]!;
      if (movedMask[a] || movedMask[b] || movedMask[c]) expectedFaces.push(t / 3);
    }
    const viaVertices: Int32Array = opening.facesOf(movedVertices);
    const viaMask: Int32Array = opening.faces(movedMask);
    assert.deepEqual([...viaVertices], expectedFaces);
    assert.deepEqual([...viaMask], expectedFaces);
    assert.equal(indexReads, SHEET.indices.length);

    // Reusing inspectTurned's ordered turned list in open avoids a second turned scan over distant faces.
    const allFaces: Int32Array = opening.faces(EVERY);
    let corner0Reads: number = 0;
    const countedMixed: ArrayLike<number> = new Proxy(mixed, {
      get(target, prop, receiver) {
        if (prop === "0") ++corner0Reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const inspected = opening.inspectTurned(countedMixed, parts, allFaces);
    assert.ok(inspected.area > 0 && inspected.triangles.length > 0);
    // Ascending order strictly preserved.
    for (let i: number = 1; i < inspected.triangles.length; ++i)
      assert.ok(inspected.triangles[i]! > inspected.triangles[i - 1]!);
    const readsAfterInspect: number = corner0Reads;
    assert.ok(readsAfterInspect > 0);
    const reusedShifts = opening.open(
      countedMixed,
      parts,
      allFaces,
      undefined,
      inspected.triangles,
    );
    // Vertex 0 lies >15 mm from the fold column (outside REACH), so open() never re-reads it when turnedTriangles is reused.
    assert.equal(corner0Reads, readsAfterInspect);
    const coldShifts = opening.open(mixed, parts, allFaces);
    assert.deepEqual([...reusedShifts.entries()], [...coldShifts.entries()]);
  });
});
