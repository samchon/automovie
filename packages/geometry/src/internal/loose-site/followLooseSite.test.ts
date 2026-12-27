import type { IAutoMovieRigLooseCord, IAutoMovieRigLooseSheet, IAutoMovieRigLooseVolume } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseBlock } from "./ILooseBlock";
import type { ILooseSite } from "./ILooseSite";
import { followLooseSite } from "./followLooseSite";

const MATTER = { id: "part", material: "stuff", damping: 0, fixed: [] } as const;
const sheet = (rest: readonly number[], triangles: readonly number[]): IAutoMovieRigLooseSheet => ({
  ...MATTER, type: "sheet", rest: Float64Array.from(rest), triangles: Uint32Array.from(triangles), thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
});
const cord = (rest: readonly number[], closed: boolean = false): IAutoMovieRigLooseCord => ({
  ...MATTER, type: "cord", rest: Float64Array.from(rest), closed, radius: 0.005, density: 0.1, stretch: null, bend: 0, twist: 0,
});

/** A change after which each point comes from up to three others with the given weights. */
const change = (origins: readonly (readonly (readonly [point: number, weight: number])[])[], cells?: readonly number[]): ILooseBlock => ({
  points: origins.length,
  from: {
    points: Uint32Array.from(origins.flatMap((one) => [0, 1, 2].map((corner) => one[corner]?.[0] ?? one[0]![0]))),
    weights: Float64Array.from(origins.flatMap((one) => [0, 1, 2].map((corner) => one[corner]?.[1] ?? 0))),
  },
  ...(cells ? { cells: Uint32Array.from(cells) } : {}),
});
const one = (point: number): readonly (readonly [number, number])[] => [[point, 1]];

/** The place at rest of a site. */
const placeOf = ({ rest, weights }: ILooseSite): readonly number[] =>
  [0, 1, 2].map((axis) => weights.reduce((sum, weight, index) => sum + weight * rest[3 * index + axis]!, 0));
const carriers = ({ points, weights }: ILooseSite): readonly number[] => [...points].filter((_, index) => weights[index]! > 0);
const near = (a: readonly number[], b: readonly number[], error: number): void => a.forEach((value, axis) => assert.ok(Math.abs(value - b[axis]!) <= error, `${value} is not ${b[axis]}`));

describe("Following a site through the changes of a loose part", (): void => {
  /** Two triangles over the edge from point 1 to point 2. */
  const pair: IAutoMovieRigLooseSheet = sheet([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], [0, 1, 2, 1, 3, 2]);
  let state: number = 7;
  const draw = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  test("what carries a site and its neighbours are read, and a change of nothing gives the same", (): void => {
    const [first, second] = followLooseSite(pair, [{ index: 0, weight: 1 }], [{ points: 4 }, { points: 4 }]);
    assert.ok(first);
    assert.equal(second, first);
    assert.deepEqual([[...first.points], [...first.weights], first.tangent], [[0, 1, 2], [1, 0, 0], null]);
    assert.deepEqual([...first.rest], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const solid: IAutoMovieRigLooseVolume = {
      ...MATTER, type: "volume", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1), tetrahedra: Uint32Array.of(0, 1, 2, 3, 1, 2, 3, 4),
      density: 600, stiffness: 1000, contraction: 0.4,
    };
    assert.deepEqual([...followLooseSite(solid, [{ index: 0, weight: 1 }], [{ points: 5 }])[0]!.points], [0, 1, 2, 3]);
    assert.deepEqual([...followLooseSite(solid, [{ index: 1, weight: 1 }], [{ points: 5 }])[0]!.points], [0, 1, 2, 3, 4]);
  });

  const tetrahedron: IAutoMovieRigLooseVolume = {
    ...MATTER,
    type: "volume",
    rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
    tetrahedra: Uint32Array.of(0, 1, 2, 3),
    density: 600,
    stiffness: 1000,
    contraction: 0.4,
  };
  // Keep the base and cut the tip back to the centroid.
  const shortened: ILooseBlock = {
    points: 4,
    from: {
      points: Uint32Array.of(0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 3, 2, 0, 1, 2, 3),
      weights: Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0.25, 0.25, 0.25, 0.25),
    },
  };

  test("four origins place the new tip at the centroid between blocks of three", (): void => {
    const same: ILooseBlock = change([one(0), one(1), one(2), one(3)]);
    const [before, cut, after]: readonly (ILooseSite | null)[] = followLooseSite(
      tetrahedron, [{ index: 0, weight: 1 }], [same, shortened, same],
    );
    assert.ok(before && cut && after);
    assert.deepEqual(before.rest, tetrahedron.rest);
    near([...cut.rest], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.25, 0.25, 0.25], 1e-14);
    assert.deepEqual(after.rest, cut.rest);
  });

  test("a point supplied by the fourth origin alone remains the carrier", (): void => {
    const [cut]: readonly (ILooseSite | null)[] = followLooseSite(
      tetrahedron, [{ index: 2, weight: 1 }], [shortened],
    );
    assert.ok(cut);
    assert.deepEqual(carriers(cut), [2]);
    near(placeOf(cut), [0, 1, 0], 1e-14);
  });

  test("the direction of a cord is that between both neighbours, at an end that of its last piece", (): void => {
    const rest: readonly number[] = [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0];
    const tangent = (closed: boolean, index: number): readonly (readonly [number, number])[] => {
      const site: ILooseSite = followLooseSite(cord(rest, closed), [{ index, weight: 1 }], [{ points: 4 }])[0]!;
      return [...site.points].map((point, at) => [point, site.tangent![at]!] as const);
    };
    assert.deepEqual(tangent(false, 1), [[0, -1], [1, 0], [2, 1]]);
    assert.deepEqual(tangent(false, 0), [[0, -1], [1, 1]]);
    assert.deepEqual(tangent(false, 3), [[2, -1], [3, 1]]);
    assert.deepEqual(tangent(true, 0), [[0, 0], [1, 1], [3, -1]]);
  });

  test("a triangle that is cut from side to side leaves its site on one half and at its place", (): void => {
    for (let number: number = 0; number < 1000; ++number) {
      const size: number = 0.01 + 100 * draw();
      const rest: readonly number[] = Array.from({ length: 9 }, () => size * (draw() - 0.5));
      const raw: readonly number[] = [draw(), draw(), draw()];
      const total: number = raw[0]! + raw[1]! + raw[2]!;
      const [s, t] = [0.02 + 0.96 * draw(), 0.02 + 0.96 * draw()];
      const [onFirst, onSecond] = [[[0, 1 - s], [1, s]], [[0, 1 - t], [2, t]]] as const;
      const once: ILooseBlock = change([one(0), one(1), one(2), onFirst, onSecond, onFirst, onSecond], [0, 3, 4, 5, 1, 2, 5, 2, 6]);
      const [whole, cut] = followLooseSite(sheet(rest, [0, 1, 2]), raw.map((weight, index) => ({ index, weight: weight / total })), [{ points: 3 }, once]);
      assert.ok(whole && cut);
      near(placeOf(cut), placeOf(whole), 1e-10 * size);
      const half: readonly number[] = cut.points.includes(0) ? [0, 3, 4] : [1, 2, 5, 6];
      assert.ok([...cut.points].every((point) => half.includes(point)));
      // The half that holds the place is the one on whose side of the cut the site lies.
      const inside: boolean = raw[1]! / total / s + raw[2]! / total / t < 1;
      assert.equal(cut.points.includes(0), inside);
    }
  });

  test("an inserted point alone carries its site even after an adjacent triangle disappears", (): void => {
    const inserted = change([one(0), one(1), one(2), one(3), [[0, 0.5], [1, 0.25], [2, 0.25]]],
      [0, 1, 4, 1, 3, 2, 1, 2, 4, 2, 0, 4]);
    const remaining = change([one(1), one(2), one(4)], [0, 1, 2]);
    const [first, last] = followLooseSite(pair, [
      { index: 0, weight: 0.5 }, { index: 1, weight: 0.25 }, { index: 2, weight: 0.25 },
    ], [inserted, remaining]);
    assert.ok(first && last);
    assert.deepEqual(carriers(first), [4]);
    assert.deepEqual([...first.points], [0, 1, 2, 4]);
    assert.equal(first.weights[3], 1);
    assert.deepEqual(carriers(last), [2]);
    assert.equal(last.weights[2], 1);
    near(placeOf(last), [0.25, 0.25, 0], 1e-15);
  });

  test("a second cut finds the site where the first one left it", (): void => {
    const rest: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const half: ILooseBlock = change([one(0), one(1), one(2), [[0, 0.5], [1, 0.5]], [[0, 0.5], [2, 0.5]], [[0, 0.5], [1, 0.5]], [[0, 0.5], [2, 0.5]]], [0, 3, 4, 5, 1, 2, 5, 2, 6]);
    const again: ILooseBlock = change([one(0), one(3), one(4), [[0, 0.5], [3, 0.5]], [[0, 0.5], [4, 0.5]], [[0, 0.5], [3, 0.5]], [[0, 0.5], [4, 0.5]]], [0, 3, 4, 5, 1, 2, 5, 2, 6]);
    const [first, second] = followLooseSite(sheet(rest, [0, 1, 2]), [{ index: 0, weight: 0.7 }, { index: 1, weight: 0.2 }, { index: 2, weight: 0.1 }], [half, again]);
    assert.ok(first && second);
    near(placeOf(first), [0.2, 0.1, 0], 1e-14);
    near(placeOf(second), [0.2, 0.1, 0], 1e-14);
    assert.deepEqual(carriers(first), [0, 3, 4]);
    assert.ok(second.points.every((point) => point >= 1));
    assert.ok(!second.points.includes(0));
  });

  test("a cut along an edge parts what stood on both sides", (): void => {
    const parted: ILooseBlock = change([one(0), one(1), one(2), one(3), one(1), one(2)], [0, 1, 2, 4, 3, 5]);
    const read = (points: readonly number[]): ILooseSite => followLooseSite(pair, points.map((index) => ({ index, weight: 1 / points.length })), [parted])[0]!;
    // A site of one point stays with the first of its copies, and its neighbours are those on that side.
    assert.deepEqual([...read([1]).points], [0, 1, 2]);
    assert.deepEqual(carriers(read([0, 1, 2])), [0, 1, 2]);
    near(placeOf(read([0, 1, 2])), [1 / 3, 1 / 3, 0], 1e-14);
    assert.deepEqual(carriers(read([1, 3, 2])), [3, 4, 5]);
    // One that spans both triangles goes to the one in which its place lies.
    const wide: ILooseSite = followLooseSite(pair, [{ index: 0, weight: 0.2 }, { index: 3, weight: 0.8 }], [parted])[0]!;
    assert.deepEqual([...wide.points], [3, 4, 5]);
    near(placeOf(wide), [0.8, 0.8, 0], 1e-14);
  });

  test("a change elsewhere leaves a site alone, whatever numbers its points get", (): void => {
    const strip: IAutoMovieRigLooseSheet = sheet([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0, 1, 2, 0], [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
    // The points are numbered from the last to the first, and the last triangle is cut off.
    const moved: ILooseBlock = change([one(5), one(4), one(3), one(2), one(1), one(0), one(3), one(4)], [5, 4, 3, 4, 2, 3, 3, 2, 1, 6, 0, 7]);
    const [whole, after] = followLooseSite(strip, [{ index: 0, weight: 0.5 }, { index: 1, weight: 0.3 }, { index: 2, weight: 0.2 }], [{ points: 6 }, moved]);
    assert.ok(whole && after);
    const places = ({ rest, weights }: ILooseSite): readonly string[] => [...weights].map((weight, index) => `${rest.subarray(3 * index, 3 * index + 3)} ${weight}`).sort((a, b) => (a < b ? -1 : 1));
    assert.deepEqual(places(after), places(whole));
  });

  test("a site is gone with the matter that carried it", (): void => {
    const torn: ILooseBlock = change([one(1), one(2), one(3)], [0, 2, 1]);
    const gone: ILooseBlock = change([one(0), one(1), one(2)]);
    assert.deepEqual(followLooseSite(pair, [{ index: 0, weight: 1 }], [{ points: 4 }, torn, { points: 3 }, gone]).map((site) => site === null), [false, true, true, true]);
    assert.ok(followLooseSite(pair, [{ index: 3, weight: 1 }], [torn])[0]);
  });

  test("a cord that is cut beside a site keeps it on its piece", (): void => {
    const rest: readonly number[] = [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0];
    const parted: ILooseBlock = change([one(0), one(1), one(2), one(3), [[1, 0.5], [2, 0.5]], [[1, 0.5], [2, 0.5]]], [0, 1, 1, 4, 5, 2, 2, 3]);
    const site = (carried: readonly (readonly [number, number])[]): ILooseSite => followLooseSite(cord(rest), carried.map(([index, weight]) => ({ index, weight })), [parted])[0]!;
    assert.deepEqual([...site([[1, 1]]).points], [0, 1, 4]);
    assert.deepEqual([...site([[2, 1]]).points], [2, 3, 5]);
    const between: ILooseSite = site([[1, 0.25], [2, 0.75]]);
    assert.deepEqual(carriers(between), [2, 5]);
    near(placeOf(between), [1.75, 0, 0], 1e-14);
  });
});
