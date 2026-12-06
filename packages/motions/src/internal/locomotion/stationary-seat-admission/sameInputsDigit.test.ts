import type { IAutoMovieHumanDigitGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsDigit } from "./sameInputsDigit";

const DIGIT: IAutoMovieHumanDigitGoal = {
  point: { x: 0.2, y: 1, z: 0.3 },
  normal: { x: 0, y: 1, z: 0 },
  surface: "pad",
  slide: false,
  on: "leftIndexDistal",
  contact: true,
};

test("matches a digit goal with the same point, normal and flags", () => {
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, point: { ...DIGIT.point }, normal: { x: 0, y: 1, z: 0 } }), true);
  assert.equal(sameInputsDigit({ point: DIGIT.point, surface: "tip" }, { point: DIGIT.point, surface: "tip" }), true);
});

test("tells apart a digit goal by any one field", () => {
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, point: { x: 0.2, y: 1, z: 0.31 } }), false);
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, normal: undefined }), false);
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, surface: "tip" }), false);
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, slide: true }), false);
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, on: "leftMiddleDistal" }), false);
  assert.equal(sameInputsDigit(DIGIT, { ...DIGIT, contact: undefined }), false);
});
