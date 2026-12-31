import type { IAutoMovieConstructionLoft, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { meshSections } from "../section-form/meshSections";
import { prepareLoftForm } from "../section-form/prepareLoftForm";
import { meshLoftWithSeam } from "./meshLoftWithSeam";

const round = (radius: number): IAutoMovieConstructionLoft.IKnot[] => Array.from({ length: 8 }, (_, i) =>
  ({ point: [radius * Math.cos(Math.PI * i / 4), radius * Math.sin(Math.PI * i / 4)] }));
const LOFT: IAutoMovieConstructionLoft = {
  type: "loft", name: "vase",
  axis: { type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 0, z: 1 } },
  loops: [{ name: "skin", sections: [
    { station: 0, outline: round(0.1) }, { station: 0.4, outline: round(0.2) }, { station: 1, outline: [{ point: [0, 0] }] },
  ] }],
};

/** Every face by the places of its corners, in an order that the numbers of the vertices do not change. */
function facesOf({ positions, indices }: Pick<IAutoMovieMesh, "positions" | "indices">): string[] {
  const corners: string[] = [...indices!].map((v) => positions.slice(3 * v, 3 * v + 3).join());
  return corners.flatMap((_, i) => i % 3 ? [] : [corners.slice(i, i + 3).join(" ")]).sort();
}

test("a loft with a strip at its end follows each bend of its axis as the plain one does", () => {
  // The axis sways by 10 mm between two sections and lies on its chord at every 200 mm.
  const sway: readonly number[] = [0, 1, 0, -1, 0, 1, 0, -1, 0];
  const upright = (x: number, y: number) => ({ x, y, z: 0 });
  const axes: readonly IAutoMovieConstructionLoft["axis"][] = [
    { type: "curved", step: 0.02, u: { x: 1, y: 0, z: 0 }, knots: sway.map((side, i) => ({ station: i / 10, point: upright(side / 100, i / 10) })) },
    { type: "level", origin: {
      x: { knots: sway.map((side, i) => ({ site: `x.${i}`, station: i / 10, value: side / 100 })) },
      z: { knots: [0, 0.8].map((station) => ({ site: `z.${station}`, station, value: 0 })) },
    } },
    { type: "jointed", up: { x: 0, y: 0, z: 1 }, halves: [0.1, 0.1],
      centres: [upright(0, 0), upright(0, 0.3), upright(0.25, 0.3), upright(0.25, 0.7)] },
  ];
  for (const [i, axis] of axes.entries()) {
    const loft: IAutoMovieConstructionLoft = { type: "loft", name: "post", axis,
      loops: [{ name: "skin", sections: [{ station: 0, outline: round(0.05) }, { station: 0.8, outline: round(0.05) }] }] };
    const form = prepareLoftForm(loft, DRAWN_DEVIATION / 2);
    assert.ok(form.success, JSON.stringify(form));
    const plain = meshSections(form.value, DRAWN_DEVIATION / 2);
    assert.ok(plain.success);
    assert.deepEqual(facesOf(meshLoftWithSeam(loft, {})), facesOf(plain.value));

    // From its two sections alone the wall runs straight through the first bends.
    const straight = meshSections({ ...form.value, walls: form.value.walls.map((wall) => ({ ...wall, marks: [0, 0.8] })) }, DRAWN_DEVIATION / 2);
    assert.ok(straight.success);
    if (i < 2) assert.ok(straight.value.positions.length < plain.value.positions.length);

    if (i > 0) continue;
    // The quarters of a strip of 0.4 m lie on four knots of the curved axis, which so gives no second row.
    const strip = meshLoftWithSeam(loft, { ends: [{ loop: "skin", end: "first", strip: 0.4, bend: () => ({ x: 0, y: 0 }) }] });
    const whole = meshLoftWithSeam(loft, {});
    assert.equal(strip.indices!.length, whole.indices!.length);
    assert.equal(strip.positions.length, whole.positions.length);
    for (const [k, value] of strip.positions.entries())
      assert.ok(Math.abs(value - whole.positions[k]!) <= 1e-12);
  }
});

test("without a seam to cross a loft has the faces of its plain sections", () => {
  const form = prepareLoftForm(LOFT, DRAWN_DEVIATION / 2);
  assert.ok(form.success);
  const plain = meshSections(form.value, DRAWN_DEVIATION / 2);
  assert.ok(plain.success);
  const [expected, whole] = [facesOf(plain.value), facesOf(meshLoftWithSeam(LOFT, {}))];
  assert.deepEqual(whole, expected);
  // Where a seam runs through the first end, the walls stay and its cap goes.
  const open = facesOf(meshLoftWithSeam(LOFT, { omitCapsAt: new Set([0]) }));
  const ends = (face: string): boolean => face.split(" ").every((corner) => Number(corner.split(",")[1]) === 0);
  assert.ok(expected.some(ends));
  assert.deepEqual(open, expected.filter((face) => !ends(face)));
});
