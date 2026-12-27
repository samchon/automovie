import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { gatherHumanHairRoots } from "./gatherHumanHairRoots";
import { pickHumanHairRoots } from "./pickHumanHairRoots";

test("every follicle that is not drawn goes to the nearest one that is", (): void => {
  const count: number = 1_600;
  const roots: IHumanHairRoots = {
    count,
    // A square of 40 follicles a side, a millimetre apart, a little out of line.
    positions: Float64Array.from({ length: 3 * count }, (_: unknown, i: number): number => {
      const at: number = Math.floor(i / 3);
      return [0.001 * (at % 40), 0, 0.001 * Math.floor(at / 40) + 0.0002 * (at * 0.618 % 1)][i % 3]!;
    }),
    normals: Float64Array.from({ length: 3 * count }, (_: unknown, i: number): number => i % 3 === 1 ? 1 : 0),
    edges: new Float64Array(count).fill(0.05),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => i + 1),
  };
  const { positions, others }: IHumanPickedHairRoots = gatherHumanHairRoots(
    roots, pickHumanHairRoots(roots, 400, (): number => 0),
  );
  assert.equal(others!.reduce((sum: number, { length }): number => sum + length / 3, 0), 1_200);
  others!.forEach((places: readonly number[], own: number): void => {
    for (let at: number = 0; at < places.length; at += 3) {
      const far = (to: number): number => AutoMovieGeometryMath.hypot(
        positions[3 * to]! - places[at]!, positions[3 * to + 1]! - places[at + 1]!, positions[3 * to + 2]! - places[at + 2]!,
      );
      for (let to: number = 0; to < 400; ++to) assert.ok(far(own) <= far(to));
    }
  });
});

test("an empty draw has no followers and ties keep the first cell even at a clipped edge", (): void => {
  const step: number = 1 / 1024;
  const roots: IHumanHairRoots = {
    count: 6,
    positions: Float64Array.from([
      0, 0, 4, 0, 0, 0, 4, 4, 0, 4, 4, 4, 0, 0, 1, 0, 0, 3,
    ], (x) => x * step),
    normals: new Float64Array(18),
    edges: new Float64Array(6),
    keys: Uint32Array.from([1, 2, 3, 4, 5, 6]),
  };
  assert.deepEqual(gatherHumanHairRoots(roots, pickHumanHairRoots(roots, 0)).others, []);
  const picked: IHumanPickedHairRoots = {
    count: 4, positions: roots.positions.slice(0, 12), normals: roots.normals.slice(0, 12),
    edges: roots.edges.slice(0, 4), keys: roots.keys.slice(0, 4), stands: new Float64Array(4).fill(1),
  };
  assert.deepEqual(gatherHumanHairRoots(roots, picked).others, [[0, 0, 3 * step], [0, 0, step], [], []]);
  // All four fall in the same cell. The two identical nearest roots retain drawing order.
  const repeated = { ...picked, positions: new Float64Array(12) };
  assert.deepEqual(gatherHumanHairRoots(roots, repeated).others, [
    [0, 0, 4, 4, 4, 0, 4, 4, 4, 0, 0, 1, 0, 0, 3].map((x) => x * step), [], [], [],
  ]);
});
