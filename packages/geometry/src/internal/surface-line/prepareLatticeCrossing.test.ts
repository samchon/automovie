import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { normalize } from "../vectors/vector3/normalize";
import { prepareLatticeCrossing } from "./prepareLatticeCrossing";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const SIZE: number = 8;
const BOUNDARY: readonly IAutoMovieEnvironmentPlanPoint[] = [{ x: 0, z: 0 }, { x: SIZE, z: 0 }, { x: SIZE, z: SIZE }, { x: 0, z: SIZE }];
/** The height x z / 8, which every grid of cells holds without error. */
const height = (x: number, z: number): number => (x * z) / 8;

/** A grid over the same square whose stored heights are counted as they are read. */
function grid(cells: number): { rule: IAutoMovieHeightRule.IHeightfield; count: () => number } {
  let read: number = 0;
  const spacing: number = SIZE / cells;
  const samples: number[] = Array.from({ length: (cells + 1) ** 2 }, (_, one) =>
    height((one % (cells + 1)) * spacing, Math.floor(one / (cells + 1)) * spacing));
  return {
    rule: {
      kind: "heightfield", originX: 0, originZ: 0, spacingX: spacing, spacingZ: spacing, columns: cells + 1, rows: cells + 1,
      samples: new Proxy(samples, {
        get: (all, name) => {
          if (typeof name === "string" && /^\d+$/.test(name)) ++read;
          return Reflect.get(all, name) as unknown;
        },
      }),
    },
    count: () => {
      const before: number = read;
      read = 0;
      return before;
    },
  };
}
/** The height read at the four corners around a place, as a ground reads it. */
const heightOf = ({ samples, spacingX, columns }: IAutoMovieHeightRule.IHeightfield) => (x: number, z: number): number => {
  const cell = (one: number): number => Math.min(columns - 2, Math.max(0, Math.floor(one / spacingX)));
  const [column, row]: readonly [number, number] = [cell(x), cell(z)];
  const [u, v]: readonly [number, number] = [Math.min(1, Math.max(0, x / spacingX - column)), Math.min(1, Math.max(0, z / spacingX - row))];
  const corner = (right: number, front: number): number => samples[(row + front) * columns + column + right]!;
  return (1 - v) * ((1 - u) * corner(0, 0) + u * corner(1, 0)) + v * ((1 - u) * corner(0, 1) + u * corner(1, 1));
};
/** A line that comes down over the square from x = 1 and z = 2, with the place where it meets x z / 8. */
const LINES: readonly (readonly [from: IAutoMovieVector3, along: IAutoMovieVector3])[] = [
  [at(1, 3, 2), normalize(at(1, -1, 0.5))],
  [at(7.3, 7, 6.1), normalize(at(-0.4, -1, -0.7))],
  [at(0.2, 0.5, 7.7), normalize(at(1, 0, 0))],
];

describe("A line over a height grid", () => {
  test("it meets the ground where the line and the height x z / 8 are equal", () => {
    for (const cells of [4, 16, 64]) {
      const { rule } = grid(cells);
      const cross = prepareLatticeCrossing(rule, BOUNDARY, heightOf(rule));
      for (const [from, along] of LINES) {
        // from.y + s y = (from.x + s x) (from.z + s z) / 8
        const [square, linear, still]: readonly [number, number, number] = [
          (along.x * along.z) / 8,
          (from.x * along.z + from.z * along.x) / 8 - along.y,
          height(from.x, from.z) - from.y,
        ];
        const root: number = Math.sqrt(linear * linear - 4 * square * still);
        const expected: number = (2 * still) / (-linear - root);
        const inside: readonly number[] = cross(from, along).filter((one) => {
          const [x, z]: readonly [number, number] = [from.x + one * along.x, from.z + one * along.z];
          return one >= 0 && x >= 0 && x <= SIZE && z >= 0 && z <= SIZE;
        });
        assert.ok(inside.length > 0, `${cells}`);
        for (const one of inside) assert.ok(Math.abs(one - expected) < 1e-12, `${cells}: ${one} instead of ${expected}`);
      }
    }
  });

  test("the first line reads the grid once, and the next ones read only the cells that they pass", () => {
    const reads: readonly number[] = [32, 64].map((cells) => {
      const { rule, count } = grid(cells);
      const cross = prepareLatticeCrossing(rule, BOUNDARY, heightOf(rule));
      cross(...LINES[0]!);
      assert.ok(count() >= (cells + 1) ** 2, "the count sees the pass over the whole grid that every line made before");
      cross(...LINES[0]!);
      const again: number = count();
      assert.ok(again < (cells + 1) ** 2, `${cells}: ${again}`);
      return again;
    });
    // Twice the cells to each side are four times the samples and twice the cells under the line. A stretch
    // of the line takes at most four heights of four samples, and its two ends may each add one.
    assert.ok(reads[1]! <= 2 * reads[0]! + 32, reads.join());
  });

  test("a line that stays over one cell reads as little of a fine grid as of a coarse one", () => {
    const from: IAutoMovieVector3 = at(4.01, 10, 4.01);
    const along: IAutoMovieVector3 = normalize(at(1e-4, -1, 1e-4));
    const reads: readonly number[] = [32, 128].map((cells) => {
      const { rule, count } = grid(cells);
      const cross = prepareLatticeCrossing(rule, BOUNDARY, heightOf(rule));
      cross(from, along);
      count();
      assert.equal(cross(from, along).length, 1);
      return count();
    });
    // Three heights of four samples, and one more for the root that lies outside of the stretch.
    assert.deepEqual(reads, [16, 16]);
  });
});
