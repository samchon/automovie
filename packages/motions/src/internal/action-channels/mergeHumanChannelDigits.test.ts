import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import type { IHumanChannelHand } from "./IHumanChannelHand";
import { mergeHumanChannelDigits } from "./mergeHumanChannelDigits";

const NONE: IHumanChannelHand = {
  hand: false,
  thumb: false,
  index: false,
  middle: false,
  ring: false,
  little: false,
};

/** A digit goal told apart by identity. */
function goal(): IAutoMovieHumanDigitGoal {
  return { point: { x: 0, y: 0, z: 0 }, surface: "tip" };
}

test("takes each claimed digit's goal from the written posture and the others from the base", () => {
  const base: IAutoMovieMotionHumanPosture["digits"] = {
    leftThumb: goal(),
    rightIndex: goal(),
  };
  const written: IAutoMovieMotionHumanPosture["digits"] = {
    leftThumb: goal(),
    rightLittle: goal(),
  };
  const merged: IAutoMovieMotionHumanPosture["digits"] = mergeHumanChannelDigits(
    { ...NONE, thumb: true },
    { ...NONE, little: true },
    base,
    written,
  );
  assert.equal(merged?.leftThumb, written!.leftThumb);
  assert.equal(merged?.rightIndex, base!.rightIndex);
  assert.equal(merged?.rightLittle, written!.rightLittle);
  assert.deepEqual(Object.keys(merged!), ["leftThumb", "rightIndex", "rightLittle"]);
});

test("keeps no digit record where no digit has a goal", () => {
  assert.equal(mergeHumanChannelDigits(NONE, NONE, undefined, undefined), undefined);
  // The base's only goal goes with its claimed digit, which the written
  // posture leaves free.
  assert.equal(
    mergeHumanChannelDigits({ ...NONE, index: true }, NONE, { leftIndex: goal() }, {}),
    undefined,
  );
});
