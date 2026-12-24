import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { foldHumanArch } from "./foldHumanArch";

const { teeth } = createHumanSkinTubeFace().mouth;

test("two sides that reflect each other give the right one", (): void => {
  const right: IAutoMovieHumanToothPlacement[] = teeth.filter((t) => t.jaw === "upper" && t.side === "right");
  const row: IAutoMovieHumanToothPlacement[] = foldHumanArch(teeth, "upper");
  assert.deepEqual(row.map(({ name }) => name), right.map(({ name }) => name));
  row.forEach(({ neck, out }, i) => {
    assert.deepEqual(neck, right[i]!.neck);
    out.forEach((value, k) => assert.ok(Math.abs(value - right[i]!.out[k]!) < 1e-12));
  });
});

test("a pair stands between its two places and holds the larger crown", (): void => {
  const own: IAutoMovieHumanToothPlacement[] = teeth.map((tooth) => tooth.name === "upper.left.canine"
    ? { ...tooth, neck: [tooth.neck[0] + 2, tooth.neck[1], tooth.neck[2]], crown: { ...tooth.crown, depth: 12, missing: true } }
    : tooth);
  const [usual, moved] = [foldHumanArch(teeth, "upper")[2]!, foldHumanArch(own, "upper")[2]!];
  assert.ok(Math.abs(moved.neck[0] - usual.neck[0] - 1) < 1e-12);
  assert.deepEqual([moved.crown.depth, moved.crown.missing], [12, undefined]);
});
