import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanTestFace } from "../test/appearance/placeHumanTestFace";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";
import { prepareHumanWrinkles } from "./prepareHumanWrinkles";

test.each([0.9, 1.1])("the forehead, eyes and lips stay continuous at grid boundaries at scale %s", (scale) => {
  const face = placeHumanTestFace(scale, 1, 1600);
  const curves = layHumanWrinkleCurves(face, 3);
  const height = prepareHumanWrinkles(face, 3);
  const left: number = Math.min(...curves.map(({ low }) => low[0]));
  const bottom: number = Math.min(...curves.map(({ low }) => low[1]));
  const right: number = Math.max(...curves.map(({ high }) => high[0]));
  const top: number = Math.max(...curves.map(({ high }) => high[1]));
  // Sample one micrometre across each cell edge, in millimetres.
  for (const y of [face.browPeak[1] + 7, face.eye[1] - 5, face.upperLipBorder + 2, face.lowerLipBorder - 2])
    for (let x: number = left; x <= right; x += 3)
      assert.ok(Math.abs(height(x - 0.0005, y, 1) - height(x + 0.0005, y, 1)) < 0.01, `across ${x}, ${y}`);
  for (const x of [face.eyeOuter[0] + 4, face.eye[0], face.mouthCorner[0], 5])
    for (let y: number = bottom; y <= top; y += 3)
      assert.ok(Math.abs(height(x, y - 0.0005, 1) - height(x, y + 0.0005, 1)) < 0.01, `up ${x}, ${y}`);
});
