import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import type { IHumanFaceGloss } from "./IHumanFaceGloss";
import { weighHumanFaceGloss } from "./weighHumanFaceGloss";

type IFace = Parameters<typeof weighHumanFaceGloss>[0];

/** A face whose lips close at a height of 1600 mm. */
const FACE: IFace = {
  axis: 0.01, radius: 0.09, eye: [32, 1666], eyeOuter: [47, 1665], browPeak: [33, 1682], noseWing: [17, 1634],
  noseBase: 1622, mouthLine: 1600, foreheadTop: 1730, menton: 1555,
};

/** Gloss at an arc across the face and a height over the lips, millimetres. */
function weigh(across: number, up: number, facing: number = 1): IHumanFaceGloss {
  const angle: number = across / 1000 / FACE.radius;
  return weighHumanFaceGloss(
    FACE, FACE.axis + FACE.radius * AutoMovieGeometryMath.cos(angle), (1600 + up) / 1000,
    FACE.radius * AutoMovieGeometryMath.sin(angle), facing,
  );
}

test("every region of the face has its measured gloss in its middle", (): void => {
  // Strength before the factor of four, and width, of figure 15.
  const places: readonly (readonly [string, number, number, number, number])[] = [
    ["nose", 0, 45, 0.304, 0.234], ["forehead", 0, 105, 0.271, 0.270], ["cheek", 48, 35, 0.234, 0.274],
    ["lid", 32, 66, 0.291, 0.263], ["upperLip", 0, 12, 0.247, 0.304], ["chin", 0, -25, 0.228, 0.286],
    ["jaw", 55, -15, 0.203, 0.281],
  ];
  for (const [region, across, up, measured, breadth] of places) {
    const { strength, width }: IHumanFaceGloss = weigh(across, up);
    assert.ok(Math.abs(strength - 4 * measured) < 0.01, `${region}: ${strength}`);
    assert.ok(Math.abs(width - breadth) < 0.002, `${region}: ${width}`);
  }
});

test("both sides of a face shine alike, without a step, and the body keeps its own gloss", (): void => {
  assert.deepEqual(weigh(20, 45), weigh(-20, 45));
  assert.deepEqual(weigh(0, 45, -1), HUMAN_FACE_GLOSS.body);
  assert.deepEqual(weigh(0, -120), HUMAN_FACE_GLOSS.body);
  for (let across: number = 0; across < 70; ++across)
    for (let up: number = -44; up < 125; ++up)
      for (const beside of [weigh(across + 1, up), weigh(across, up + 1)])
        assert.ok(Math.abs(beside.strength - weigh(across, up).strength) < 0.1, `${across} ${up}`);
});
