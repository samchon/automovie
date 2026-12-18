import { nclose } from "@automovie/config";
import type { IAutoMovieModelShapeMasonry } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelSolid } from "../IModelSolid";
import { formModelMasonry } from "./formModelMasonry";

interface IBox {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

function box({ geometry, local }: IModelSolid): IBox {
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "box");
  const { width, height } = geometry.shape;
  const { x, y } = local.position;
  return {
    left: x - width / 2,
    right: x + width / 2,
    bottom: y - height / 2,
    top: y + height / 2,
  };
}

/** Length over which two ranges overlap. */
function overlap(a: number, b: number, c: number, d: number): number {
  return Math.max(0, Math.min(b, d) - Math.max(a, c));
}

describe("formModelMasonry", () => {
  const wall: IAutoMovieModelShapeMasonry = {
    type: "masonry",
    width: 3,
    height: 1.5,
    depth: 0.2,
    block: { width: 0.4, height: 0.2 },
    loose: { x: 0.2, bottom: 0.4, width: 1, height: 0.6 },
  };

  it("fills the wall once, without a gap or an overlap", () => {
    const { solids } = formModelMasonry(wall);
    const boxes: IBox[] = solids.map(box);
    assert.ok(
      nclose(
        solids.reduce((sum, { volume }): number => sum + volume, 0),
        3 * 1.5 * 0.2,
        1e-12,
      ),
    );
    assert.ok(nclose(Math.min(...boxes.map(({ bottom }) => bottom)), -0.75));
    assert.ok(nclose(Math.max(...boxes.map(({ top }) => top)), 0.75));
    boxes.forEach((a: IBox, i: number): void =>
      boxes
        .slice(i + 1)
        .forEach((b: IBox): void =>
          assert.ok(
            overlap(a.left, a.right, b.left, b.right) *
              overlap(a.bottom, a.top, b.bottom, b.top) <
              1e-12,
          ),
        ),
    );
  });

  it("frees the blocks whose centres lie in the rectangle and keeps the rest", () => {
    const { solids, loose } = formModelMasonry(wall);
    const free: IBox[] = loose.map((i: number): IBox => box(solids[i]!));
    // Three courses from 0.4 to 1 m; 1 m holds two or three centres 0.4 m apart.
    const rows: number[] = [...new Set(free.map(({ bottom }) => bottom))];
    assert.equal(rows.length, 3);
    for (const { left, right, bottom, top } of free) {
      assert.ok(Math.abs((left + right) / 2 - 0.2) <= 0.5 + 1e-12);
      assert.ok(nclose(right - left, 0.4) && nclose(top - bottom, 0.2));
    }
    for (const row of rows)
      assert.ok([2, 3].includes(free.filter((b) => b.bottom === row).length));
    // One slab below, one above, and a bar on each side of three courses.
    assert.equal(solids.length - loose.length, 2 + 3 * 2);
  });

  it("breaks the joints of neighbouring courses over each other", () => {
    const { solids, loose } = formModelMasonry(wall);
    const free: IBox[] = loose.map((i: number): IBox => box(solids[i]!));
    for (const lower of free)
      for (const upper of free)
        if (nclose(lower.top, upper.bottom))
          assert.ok(Math.abs(lower.left - upper.left) > 0.2 - 1e-12);
  });

  it("refuses a rectangle off the face or without a block's centre", () => {
    for (const loose of [
      { ...wall.loose, x: 1.1 },
      { ...wall.loose, bottom: 1 },
      { ...wall.loose, bottom: -0.1 },
      { ...wall.loose, x: NaN },
    ])
      assert.throws(
        () => formModelMasonry({ ...wall, loose }),
        /leaves the wall's face/,
      );
    assert.throws(
      () =>
        formModelMasonry({
          ...wall,
          loose: { x: 0.2, bottom: 0.45, width: 0.05, height: 0.01 },
        }),
      /no block's centre/,
    );
  });
});
