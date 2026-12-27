import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { readHumanNeckRay } from "./readHumanNeckRay";

test("the posterior left neck ray keeps its outer chord apart from its mirror and opposite", (): void => {
  const chord = (face: number, x: number, z: number): IHumanSkinContour => ({
    points: [{ x, y: 100, z: z - 1 }, { x, y: 100, z: z + 1 }, { x: 2 * x, y: 100, z }],
    chords: [[0, 1]], faces: [face],
  });
  const contours = [
    chord(7, 2, 10 - 2 * Math.sqrt(3)), chord(4, -4, 10 + 4 * Math.sqrt(3)),
    chord(9, -5, 10 - 5 * Math.sqrt(3)), chord(11, 3, 10 - 3 * Math.sqrt(3)),
  ];
  const outer = readHumanNeckRay(contours, 10, -60);
  assert.ok(outer && Math.abs(outer.radius - 6) < 1e-12);
  assert.equal(outer.face, 11);
  assert.equal(readHumanNeckRay(contours, 10, -120)?.face, 9);
  assert.equal(readHumanNeckRay(contours, 10, 120)?.face, 4);
  assert.equal(readHumanNeckRay(contours, 10, 60), null);
});
