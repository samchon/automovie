import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { local } from "./local";

const spacing = { lateral: 1, depth: 1.5 };
const frame = { kind: "fixed" as const, at: { x: 0, y: 0, z: 0 }, heading: 0 };

const formation = (facing?: number, offset?: { lateral: number; depth: number }): IAutoMovieMotionHumanFormation => ({
  frame,
  blocks: [
    {
      layout: { kind: "line", ranks: 2, files: 3, spacing },
      count: 6,
      ...(facing === undefined ? {} : { facing }),
      ...(offset === undefined ? {} : { offset }),
    },
    { layout: { kind: "wedge", depth: 3, spacing }, count: 6 },
  ],
});

describe("local", () => {
  test("numbers a line block file by file within each rank, then moves into the next block", () => {
    const f = formation();
    assert.deepEqual([0, 2, 3, 5].map((i: number) => [local(f, i).block, local(f, i).rank, local(f, i).file]), [
      [0, 0, 0],
      [0, 0, 2],
      [0, 1, 0],
      [0, 1, 2],
    ]);
    // A wedge's rank r holds 2r + 1 files: slots 0 | 1 2 3 | 4 5 ...
    assert.deepEqual([6, 7, 9, 10].map((i: number) => [local(f, i).block, local(f, i).rank, local(f, i).file]), [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 2],
      [1, 2, 0],
    ]);
  });

  test("puts a later rank farther to the rear and spaces files by the lateral spacing", () => {
    const f = formation();
    assert.ok(local(f, 3).depth > local(f, 0).depth);
    assert.ok(nclose(Math.abs(local(f, 1).lateral - local(f, 0).lateral), spacing.lateral));
  });

  test("turns the block by its facing as a heading turns, then moves it by its offset", () => {
    const plain = formation();
    const turned = formation(90, { lateral: 2, depth: -1 });
    for (const i of [0, 4, 5]) {
      const p = local(plain, i);
      const q = local(turned, i);
      assert.ok(nclose(q.lateral, 2 + p.depth) && nclose(q.depth, -1 - p.lateral), `${i}`);
      assert.equal(q.facing, 90);
    }
  });

  test("throws a RangeError for a slot outside the formation", () => {
    const f = formation();
    assert.throws(() => local(f, 12), RangeError);
    assert.throws(() => local(f, -1), RangeError);
  });
});
