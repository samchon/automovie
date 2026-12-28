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
