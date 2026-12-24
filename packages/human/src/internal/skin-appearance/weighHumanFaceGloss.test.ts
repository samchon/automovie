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
    FACE, FACE.axis + FACE.radius * Math.cos(angle), (1600 + up) / 1000,
    FACE.radius * Math.sin(angle), facing,
  );
}

test("every region of the face has its measured gloss in its middle", (): void => {
  const places: readonly (readonly [keyof typeof HUMAN_FACE_GLOSS, number, number])[] = [
    ["nose", 0, 45], ["forehead", 0, 105], ["cheek", 48, 35], ["lid", 32, 66], ["upperLip", 0, 12], ["chin", 0, -25],
    ["jaw", 55, -15],
  ];
  for (const [region, across, up] of places) {
    const { strength, width }: IHumanFaceGloss = weigh(across, up);
    assert.ok(Math.abs(strength - HUMAN_FACE_GLOSS[region].strength) < 0.01, `${region}: ${strength}`);
    assert.ok(Math.abs(width - HUMAN_FACE_GLOSS[region].width) < 0.002, `${region}: ${width}`);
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
