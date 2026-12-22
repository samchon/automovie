import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanHairOutline } from "./prepareHumanHairOutline";

const DEGREE: number = Math.PI / 180;

function point(elevation: number, azimuth: number): AutoMovieVector3Tuple {
  return [
    Math.cos(elevation * DEGREE) * Math.cos(azimuth * DEGREE),
    Math.sin(elevation * DEGREE),
    Math.cos(elevation * DEGREE) * Math.sin(azimuth * DEGREE),
  ];
}

/** Roots every 10 degrees over the upper half of a 0.1 m sphere about a centre. */
function scalp(centre: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] {
  const roots: AutoMovieVector3Tuple[] = [];
  for (let up: number = 0; up <= 90; up += 10)
    for (let around: number = 0; around < 360; around += 10)
      roots.push(point(up, around).map((value: number, k: number): number =>
        centre[k]! + 0.1 * value) as AutoMovieVector3Tuple);
  return roots;
}

test("the outline of a round scalp is the scalp above and a straight wall below", (): void => {
  const centre: AutoMovieVector3Tuple = [0.02, 1.6, -0.01];
  const outline: ReturnType<typeof prepareHumanHairOutline> =
    prepareHumanHairOutline({ centre }, scalp(centre), 1.3);
  for (const around of [0, 37, 90, 181, 300, 359]) {
    // Planes 10 degrees apart leave a sphere by 1 / cos(7 degrees) at most.
    for (const up of [0, 22, 58, 90]) {
      const reach: number = outline(point(up, around));
      assert.ok(reach > 0.0995 && reach < 0.1 / Math.cos(7.1 * DEGREE), `${up} ${around}: ${reach}`);
    }
    for (const down of [15, 40, 65]) {
      const across: number = outline(point(-down, around)) * Math.cos(down * DEGREE);
      assert.ok(across > 0.0995 && across < 0.1 / Math.cos(7.1 * DEGREE), `${-down} ${around}: ${across}`);
    }
  }
});

test("skin behind the middle and above the hem widens the outline, and no other skin does", (): void => {
  const centre: AutoMovieVector3Tuple = [0, 0, 0];
  const outline: ReturnType<typeof prepareHumanHairOutline> = prepareHumanHairOutline({
    centre,
    surface: {
      // The occiput, the nose and the back of a shoulder.
      positions: [-0.12, 0, 0, 0.2, 0, 0, -0.3, -0.2, 0],
      indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    },
  }, scalp(centre), -0.1);
  assert.ok(nclose(outline([-1, 0, 0]), 0.12, 1e-9));
  assert.ok(nclose(outline([1, 0, 0]), 0.1, 1e-9));
  // The hollow under the occiput lies inside the wall that hangs from it.
  assert.ok(nclose(outline(point(-45, 180)), 0.12 / Math.cos(45 * DEGREE), 1e-9));
});
