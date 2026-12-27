import assert from "node:assert/strict";
import { test } from "vitest";

import { admitHumanSkinRows } from "./admitHumanSkinRows";

/** Three points on two parts, each on two joints, with the row of the second point changed. */
function skin(row: readonly [number, number], joints: readonly [number, number] = [0, 1]): Parameters<typeof admitHumanSkinRows>[0] {
  return {
    positions: [0, 1, 0, 0.5, 1.25, -0.125, 0, 2, 0],
    joints: 2,
    boneIndices: [0, 1, ...joints, 1, 1],
    weights: [0.5, 0.5, ...row, 1, 0],
    owners: ["trunk", "thumb"],
    coordinates: [0, 0, 0, 1, 0, 0, 0, 1, 0],
  };
}

test("admits rows that sum to one, also after storage in 16 bits", (): void => {
  admitHumanSkinRows(skin([0.25, 0.75]));
  admitHumanSkinRows(skin([Math.fround(21845 / 65535), Math.fround(43690 / 65535)]));
});

test("names the number, the part and the place of points without complete weight", (): void => {
  for (const row of [[0, 0], [1, 1], [-0.5, 1.5], [0.5, 0.49]] as const)
    assert.throws(
      (): void => admitHumanSkinRows(skin(row)),
      /^Error: 1 of 3 points .* point 1 of thumb at \(0\.5000, 1\.2500, -0\.1250\) m\.$/u,
    );
  assert.throws((): void => admitHumanSkinRows(skin([0.5, 0.5], [0, 2])), /point 1 of thumb/u);
  assert.throws((): void => admitHumanSkinRows(skin([0.5, 0.5], [0.5, 1])), /point 1 of thumb/u);
  assert.throws((): void => admitHumanSkinRows({ ...skin([0, 0]), weights: new Array<number>(6).fill(0) }), /^Error: 3 of 3 .* point 0 of trunk/u);
  assert.throws((): void => admitHumanSkinRows({ ...skin([0, 0]), coordinates: [] }), /point 1 at/u);
});
