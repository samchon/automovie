import assert from "node:assert/strict";
import { test } from "vitest";

import { weighHumanFaceOil } from "./weighHumanFaceOil";

type IFace = Parameters<typeof weighHumanFaceOil>[0];

/** A face whose lips close at a height of 1600 mm. */
const FACE: IFace = {
  axis: 0.01, radius: 0.09, eyeOuter: [47, 1665], browPeak: [33, 1682], noseWing: [17, 1634],
  foreheadTop: 1730, menton: 1555,
};

/** Oil at an arc across the face and a height over the lips, millimetres. */
function weigh(across: number, up: number, facing: number = 1): number {
  const angle: number = across / 1000 / FACE.radius;
  return weighHumanFaceOil(
    FACE, FACE.axis + FACE.radius * Math.cos(angle), (1600 + up) / 1000,
    FACE.radius * Math.sin(angle), facing,
  );
}

test("the nose and forehead carry twice the oil of the cheeks and the body the least", (): void => {
  assert.ok(weigh(0, 45) > 1.9 && weigh(0, 45) < 2.1, String(weigh(0, 45)));
  assert.ok(weigh(0, 105) > 1.8 && weigh(0, 105) < 2.1, String(weigh(0, 105)));
  assert.ok(weigh(45, 35) < 1.2, String(weigh(45, 35)));
  assert.equal(weigh(20, 45), weigh(-20, 45));
  assert.equal(weigh(0, 45, -1), 1);
  assert.equal(weigh(0, -120), 1);
});
