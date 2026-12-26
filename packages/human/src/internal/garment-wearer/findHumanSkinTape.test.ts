import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinContour } from "./IHumanSkinContour";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import type { IHumanSkinTape } from "./IHumanSkinTape";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

type Corner = readonly [left: number, front: number];

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const PLANE: IHumanSkinPlane = {
  left: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, front: { x: 0, y: 0, z: 1 },
};

/** A contour in the level plane through the origin, in millimetres. */
function outline(corners: readonly Corner[]): IHumanSkinContour {
  return { points: corners.map(([x, z]) => ({ x, y: 0, z })), chords: [], faces: [] };
}

function tape(corners: readonly Corner[]): IHumanSkinTape {
  const found: IHumanSkinTape | null = findHumanSkinTape([outline(corners)], ORIGIN, PLANE);
  assert.ok(found);
  return found;
}

/** The closed way over corners written in the order of a convex ring. */
function perimeter(ring: readonly Corner[]): number {
  return ring.reduce((sum, [x, z], i): number => {
    const [nextX, nextZ]: Corner = ring[(i + 1) % ring.length]!;
    return sum + Math.sqrt((nextX - x) * (nextX - x) + (nextZ - z) * (nextZ - z));
  }, 0);
}

/** Every cyclic shift of a ring, then of its reversal. */
function orders(ring: readonly Corner[]): Corner[][] {
  return [ring, [...ring].reverse()].flatMap((way) => way.map((_, i) => [...way.slice(i), ...way.slice(0, i)]));
}

/** Corners of an even ring about the origin. */
function round(count: number, left: number, front: number): Corner[] {
  return Array.from({ length: count }, (_, i): Corner => {
    const angle: number = i * 2 * Math.PI / count;
    return [left * AutoMovieGeometryMath.cos(angle), front * AutoMovieGeometryMath.sin(angle)];
  });
}

describe("findHumanSkinTape", (): void => {
  // Two cuts through one skin vertex can leave two points for one corner, a rounding apart.
  for (const apart of [0, 1e-13, 2.25e-13, 1e-12, 1e-9]) {
    const ring: readonly Corner[] = [[-60, -40], [55, -40], [55.7, 0], [55.7, apart], [50, 30], [-60, 40]];
    // 115 + sqrt(0.7^2 + 40^2) + sqrt(5.7^2 + 30^2) + sqrt(110^2 + 10^2) + 80.
    const expected: number = 115 + Math.sqrt(1600.49) + Math.sqrt(932.49) + Math.sqrt(12_200) + 80;

    test(`keeps the corner whose two points lie ${apart} mm apart`, (): void => {
      assert.ok(Math.abs(perimeter(ring) - expected) < 1e-9);
      for (const [name, given] of [
        ["in every order", orders(ring)],
        ["with every point doubled", orders(ring.flatMap((corner) => [corner, corner]))],
      ] as const)
        for (const corners of given) {
          const { girth, hull } = tape(corners);
          assert.ok(Math.abs(girth - expected) < 1e-9, `${name}: ${girth} for ${expected}`);
          assert.equal(hull.length, apart === 1e-9 ? 6 : 5, name);
        }
    });
  }

  test("never shortens a tape by a further point of the same skin", (): void => {
    const ring: readonly Corner[] = [[-60, -40], [55, -40], [55.7, 0], [50, 30], [-60, 40]];
    const plain: number = tape(ring).girth;
    for (const added of [[55.7, 2.25e-13], [55.7, -2.25e-13], [50, 30 + 1e-13], [-60, 0], [0, 0]] as const)
      assert.ok(tape([...ring, added]).girth >= plain - 1e-9, `${added.join()}: ${tape([...ring, added]).girth} for ${plain}`);
  });

  test("states the eight corners of an octagon whose sides the triangles divide", (): void => {
    const ring: readonly Corner[] = round(8, 150, 150);
    const divided: Corner[] = ring.flatMap(([x, z], i): Corner[] => {
      const [nextX, nextZ]: Corner = ring[(i + 1) % 8]!;
      return [0, 1 / 3, 0.5].map((share): Corner => [x + share * (nextX - x), z + share * (nextZ - z)]);
    });
    for (const corners of orders(divided)) {
      const { girth, hull } = tape(corners);
      assert.equal(hull.length, 8);
      assert.ok(Math.abs(girth - perimeter(ring)) < 1e-9, `${girth}`);
    }
  });

  test("reads a cylinder of radius 55 and its flare to 180", (): void => {
    const rows = [[1280, 180, 60.5], [1360, 180, 57.75], [1400, 55, 55], [1480, 55, 55]] as const;
    const positions: number[] = rows.flatMap(([y, left, front]) => round(48, left, front).flatMap(([x, z]) => [x, y, z]));
    const indices: number[] = [];
    for (let row: number = 0; row < 3; ++row)
      for (let i: number = 0; i < 48; ++i) {
        const [a, b]: [number, number] = [48 * row + i, 48 * row + (i + 1) % 48];
        indices.push(a, b, b + 48, a, b + 48, a + 48);
      }
    const cut = prepareHumanSkinContours({ positions, indices });
    // Halfway up the neck the faces divide each of the 48 sides once more.
    for (const [y, left, front] of [[1360, 180, 57.75], [1440, 55, 55]] as const) {
      const point: IAutoMovieVector3 = { x: 0, y, z: 0 };
      const found: IHumanSkinTape | null = findHumanSkinTape(cut(point, PLANE.up), point, PLANE);
      assert.ok(found);
      const expected: number = perimeter(round(48, left, front));
      assert.ok(Math.abs(found.girth - expected) < 1e-9, `${y}: ${found.girth} for ${expected}`);
      assert.equal(found.hull.length, 48, `${y}`);
    }
  });

  test("keeps the ends of an outline that is flat or a single place", (): void => {
    const flat: readonly Corner[] = [[-50, 0], [-10, -1e-14], [50, 0], [50, 1e-14], [0, 1e-14]];
    for (const corners of orders(flat)) assert.ok(Math.abs(tape(corners).girth - 200) < 1e-9);
    const place: readonly Corner[] = [[55, 30], [55 + 1e-13, 30], [55, 30 + 1e-13], [55 + 1e-13, 30 + 1e-13]];
    for (const corners of orders(place)) assert.ok(tape(corners).girth < 1e-9);
  });

  test("starts at the same corner in every order where two corners lie equally far", (): void => {
    const square: readonly Corner[] = [[-40, -40], [40, -40], [40, 40], [-40, 40]];
    const twins: readonly Corner[] = square.flatMap(([x, z]): Corner[] => [[x, z], [x, z + 1e-13]]);
    const first: IHumanSkinTape = tape(twins);
    assert.equal(first.hull.length, 4);
    assert.ok(Math.abs(first.girth - 320) < 1e-9, `${first.girth}`);
    for (const corners of orders(twins)) assert.deepEqual(tape(corners).hull, first.hull);
  });

  test("takes the contour around the point where one of its corners has two points", (): void => {
    // The products of both points of the corner round to one number, so that
    // the sign of their turn about the point says nothing.
    const step: number = 1 / (65_536 * 65_536 * 65_536);
    const limb: IHumanSkinContour = outline([[1, -0.5], [33.125, 31 + step], [33.125, 31 + 2 * step], [-60, 20]]);
    const crumb: IHumanSkinContour = outline([[1, -2], [2, -2], [2, -1.5]]);
    for (const contours of [[limb, crumb], [crumb, limb]])
      assert.equal(findHumanSkinTape(contours, ORIGIN, PLANE)?.contour, limb);
  });
});
