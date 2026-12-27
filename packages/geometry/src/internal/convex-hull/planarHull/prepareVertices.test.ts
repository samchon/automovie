import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";
import { prepareVertices } from "./prepareVertices";

/** Independent brute-force Andrew's monotone chain oracle over full lexicographic sort. */
function bruteHull<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(x: X, y: Y, points: readonly Point[]): Point[] {
  if (points.length < 2) return [...points];
  const sorted: Point[] = [...points].sort(
    (a: Point, b: Point): number => a[x] - b[x] || a[y] - b[y],
  );
  return prepareSortedPlanarHull(x, y)(sorted);
}

/** Deterministic linear congruential generator for reproducible test clouds. */
function makeRng(seed: number): () => number {
  let state: number = seed >>> 0;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe("prepareVertices", (): void => {
  const vertices = prepareVertices("x", "y");

  test("sorts unordered points and returns the counter-clockwise hull", (): void => {
    const points = [
      { x: 2, y: 2 },
      { x: 0, y: 0 },
      { x: 1, y: 3 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ];
    const hull = vertices(points);
    assert.deepEqual(hull, [points[1], points[4], points[0], points[2], points[5]]);
    // Shoelace area of the pentagon: 4 for the square plus 1 for the cap.
    let twice: number = 0;
    for (let i: number = 0; i < hull.length; i++) {
      const a = hull[i]!;
      const b = hull[(i + 1) % hull.length]!;
      twice += a.x * b.y - b.x * a.y;
    }
    assert.equal(twice / 2, 5);
  });

  test("copies an input of fewer than two points as it is", (): void => {
    const one = [{ x: 3, y: 4 }];
    const copied = vertices(one);
    assert.deepEqual(copied, one);
    assert.notEqual(copied, one);
    assert.deepEqual(vertices([]), []);
  });

  test("does not reorder the caller's array", (): void => {
    const points = [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }];
    vertices(points);
    assert.deepEqual(points, [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }]);
  });

  test("matches brute sort+walk with exact vertex identity across convex rings, concave star sections, duplicates, collinear sets, pentagrams and extreme scales", (): void => {
    const assertExactIdentity = <Point extends Readonly<Record<"x" | "y", number>>>(
      label: string,
      pts: readonly Point[],
    ): void => {
      const actual: Point[] = vertices(pts);
      const expected: Point[] = bruteHull("x", "y", pts);
      assert.equal(actual.length, expected.length, `${label}: length`);
      for (let i: number = 0; i < expected.length; ++i)
        assert.equal(actual[i], expected[i], `${label}: vertex ${i} identity`);
    };

    // 1. Convex CCW and CW 360-point oval rings (Human tapeHumanSkin convex case).
    const ccwOval: { readonly x: number; readonly y: number; readonly id: number }[] =
      Array.from({ length: 360 }, (_, i: number) => {
        const rad: number = (i * Math.PI) / 180;
        return { x: 120 * Math.cos(rad), y: 80 * Math.sin(rad), id: i };
      });
    assertExactIdentity("ccwOval", ccwOval);
    assertExactIdentity("cwOval", [...ccwOval].reverse());

    // 2. Concave 360-point star-shaped polar rings with deep hollows and off-origin offset.
    const deepHollow: { readonly x: number; readonly y: number; readonly id: number }[] =
      Array.from({ length: 360 }, (_, i: number) => {
        const rad: number = (i * Math.PI) / 180;
        const off1: number = (i - 90) / 10;
        const off2: number = (i - 270) / 12;
        const r: number =
          100 - 60 * Math.exp(-off1 * off1) - 45 * Math.exp(-off2 * off2);
        return { x: r * Math.cos(rad) + 15, y: r * Math.sin(rad) - 8, id: i };
      });
    assertExactIdentity("deepHollowCCW", deepHollow);
    assertExactIdentity("deepHollowCW", [...deepHollow].reverse());

    // 3. Notched square with collinear boundary points on every side (star-shaped with turn === 0 skips).
    const notchedSquare: { readonly x: number; readonly y: number; readonly id: number }[] = [];
    let id: number = 0;
    for (let k: number = 0; k < 5; ++k)
      notchedSquare.push({ x: -1 + (2 * k) / 5, y: -1, id: id++ });
    for (let k: number = 0; k < 5; ++k)
      notchedSquare.push({ x: 1, y: -1 + (2 * k) / 5, id: id++ });
    // Deep V-notch on top edge (1, 1) -> (0.5, 1) -> (0, 0.2) -> (-0.5, 1) -> (-1, 1)
    notchedSquare.push({ x: 1, y: 1, id: id++ });
    notchedSquare.push({ x: 0.5, y: 1, id: id++ });
    notchedSquare.push({ x: 0, y: 0.2, id: id++ });
    notchedSquare.push({ x: -0.5, y: 1, id: id++ });
    for (let k: number = 0; k < 5; ++k)
      notchedSquare.push({ x: -1, y: 1 - (2 * k) / 5, id: id++ });
    assertExactIdentity("notchedSquareCCW", notchedSquare);
    assertExactIdentity("notchedSquareCW", [...notchedSquare].reverse());

    // 4. Winding-number-2 star polygon (all local left turns, NOT simple convex — must reject Tier 1).
    const star2: { readonly x: number; readonly y: number; readonly id: number }[] =
      Array.from({ length: 17 }, (_, i: number) => {
        const rad: number = (((i * 2) % 17) * 2 * Math.PI) / 17;
        return { x: Math.cos(rad), y: Math.sin(rad), id: i };
      });
    assertExactIdentity("winding2Star", star2);

    // 5. Already lexicographically sorted input with duplicates and collinear points.
    const lexSorted: { readonly x: number; readonly y: number; readonly id: number }[] = [];
    for (let i: number = 0; i < 24; ++i) {
      const gx: number = Math.floor(i / 4);
      const gy: number = i % 4;
      lexSorted.push({ x: gx, y: gy, id: i * 2 });
      if (i % 5 === 0) lexSorted.push({ x: gx, y: gy, id: i * 2 + 1 });
    }
    assertExactIdentity("lexSortedWithDuplicates", lexSorted);

    // 6. Unordered clouds with duplicates at corners, collinear runs, and dense interiors.
    const rng: () => number = makeRng(42);
    for (let trial: number = 0; trial < 20; ++trial) {
      const cloud: { readonly x: number; readonly y: number; readonly id: number }[] = [];
      for (let i: number = 0; i < 64; ++i) {
        const px: number = Math.floor(rng() * 10) - 5;
        const py: number = Math.floor(rng() * 10) - 5;
        cloud.push({ x: px, y: py, id: i });
      }
      assertExactIdentity(`randomGridCloud#${trial}`, cloud);
    }

    // 7. All collinear points (horizontal, vertical, diagonal) with N >= 16.
    const collinear = Array.from({ length: 24 }, (_, i: number) => ({
      x: (i * 7) % 11,
      y: 2 * ((i * 7) % 11) + 3,
      id: i,
    }));
    assertExactIdentity("collinear24", collinear);

    // 8. Extreme scales including 1e160 where cross products overflow to Infinity.
    for (const scale of [1e-100, 1, 1e100, 1e160]) {
      const scaled = Array.from({ length: 24 }, (_, i: number) => {
        const rad: number = ((i * 5) % 24) * ((2 * Math.PI) / 24);
        const r: number = i < 12 ? scale : 0.3 * scale;
        return { x: r * Math.cos(rad), y: r * Math.sin(rad), id: i };
      });
      assertExactIdentity(`scale_${scale}`, scaled);
    }

    // 9. Tuple keys (0, 1) matching Human tapeHumanPoints.
    const tupleHull = prepareVertices(0, 1);
    const tuples: readonly (readonly [number, number])[] = Array.from(
      { length: 64 },
      (_, i: number): readonly [number, number] => {
        const rad: number = (i * 2 * Math.PI) / 64;
        const r: number = 50 - (i === 16 ? 25 : 0);
        return [r * Math.cos(rad), r * Math.sin(rad)];
      },
    );
    const gotTuples = tupleHull(tuples);
    const refTuples = bruteHull(0, 1, tuples);
    assert.equal(gotTuples.length, refTuples.length);
    for (let i: number = 0; i < refTuples.length; ++i)
      assert.equal(gotTuples[i], refTuples[i]);
  });

  test("enforces O(N) coordinate reads on convex rings, concave star rings, lex-sorted inputs and interior-heavy clouds, with shuffled-circle positive control", (): void => {
    const countReads = (
      coords: readonly (readonly [number, number])[],
    ): { readonly reads: number; readonly hullLength: number } => {
      let reads: number = 0;
      const tracked = coords.map(([px, py]: readonly [number, number]) => ({
        get x(): number {
          ++reads;
          return px;
        },
        get y(): number {
          ++reads;
          return py;
        },
      }));
      const hull = vertices(tracked);
      return { reads, hullLength: hull.length };
    };

    // Tier 1b: Strictly convex CCW ring -> ~2N reads (exact single pass, zero sort).
    const convexRing = (n: number): readonly (readonly [number, number])[] =>
      Array.from({ length: n }, (_, i: number): readonly [number, number] => {
        const a: number = (i * 2 * Math.PI) / n;
        return [100 * Math.cos(a), 80 * Math.sin(a)];
      });
    const conv256 = countReads(convexRing(256));
    const conv512 = countReads(convexRing(512));
    assert.equal(conv256.hullLength, 256);
    assert.equal(conv512.hullLength, 512);
    assert.ok(conv256.reads <= 2 * 256 + 16, `convex 256 reads=${conv256.reads}`);
    assert.ok(conv512.reads <= 2 * 512 + 16, `convex 512 reads=${conv512.reads}`);

    // Tier 2: Concave star-shaped ring (deep hollow) -> linear O(N) reads via Melkman (zero sort).
    const starHollow = (n: number): readonly (readonly [number, number])[] =>
      Array.from({ length: n }, (_, i: number): readonly [number, number] => {
        const a: number = (i * 2 * Math.PI) / n;
        const off: number = (a - Math.PI / 2) / 0.25;
        const r: number = 100 - 55 * Math.exp(-off * off);
        return [r * Math.cos(a), r * Math.sin(a)];
      });
    const star256 = countReads(starHollow(256));
    const star512 = countReads(starHollow(512));
    assert.ok(star256.hullLength < 256 && star256.hullLength > 100);
    assert.ok(star256.reads <= 7 * 256, `star 256 reads=${star256.reads}`);
    assert.ok(star512.reads <= 7 * 512, `star 512 reads=${star512.reads}`);

    // Tier 3: Interior-heavy unordered cloud -> linear O(N) reads via Akl-Toussaint filter.
    const interiorHeavy = (n: number): readonly (readonly [number, number])[] => {
      const rng: () => number = makeRng(1337 + n);
      const pts: [number, number][] = [
        [-100, -100],
        [100, -100],
        [100, 100],
        [-100, 100],
      ];
      for (let i: number = 4; i < n; ++i)
        pts.push([(rng() - 0.5) * 140, (rng() - 0.5) * 140]);
      // Shuffle deterministically so input is neither sorted nor star-shaped.
      for (let i: number = pts.length - 1; i > 0; --i) {
        const j: number = Math.floor(rng() * (i + 1));
        const tmp: [number, number] = pts[i]!;
        pts[i] = pts[j]!;
        pts[j] = tmp;
      }
      return pts;
    };
    const cloud256 = countReads(interiorHeavy(256));
    const cloud512 = countReads(interiorHeavy(512));
    assert.equal(cloud256.hullLength, 4);
    assert.equal(cloud512.hullLength, 4);
    assert.ok(cloud256.reads <= 6 * 256, `interior-heavy 256 reads=${cloud256.reads}`);
    assert.ok(cloud512.reads <= 6 * 512, `interior-heavy 512 reads=${cloud512.reads}`);

    // Positive control: shuffled circle where ALL N points lie on the hull (Akl-Toussaint keeps all N -> O(N log N) sort).
    const shuffledCircle = (n: number): readonly (readonly [number, number])[] => {
      const rng: () => number = makeRng(9001 + n);
      const pts: [number, number][] = Array.from({ length: n }, (_, i: number): [number, number] => {
        const a: number = (i * 2 * Math.PI) / n;
        return [100 * Math.cos(a), 100 * Math.sin(a)];
      });
      for (let i: number = pts.length - 1; i > 0; --i) {
        const j: number = Math.floor(rng() * (i + 1));
        const tmp: [number, number] = pts[i]!;
        pts[i] = pts[j]!;
        pts[j] = tmp;
      }
      return pts;
    };
    const pos512 = countReads(shuffledCircle(512));
    assert.equal(pos512.hullLength, 512);
    // Shuffled circle forces full sort on all 512 survivors (> 12N reads), proving the counter measures real work.
    assert.ok(pos512.reads > 12 * 512, `positive control reads=${pos512.reads}`);
  });
});
