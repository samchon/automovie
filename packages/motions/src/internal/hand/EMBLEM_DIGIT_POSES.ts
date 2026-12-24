import type {
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

import { FOLDED_FINGER as CURLED } from "./FOLDED_FINGER";
import { posedDigit } from "./posedDigit";

/** Clinical flexion of a straight digit, degrees. */
const OPEN: readonly [number, number, number] = [0, 0, 0];

/** Clinical flexion of a thumb folded over the palm, degrees. */
const THUMB_FOLDED: readonly [number, number, number] = [0, 40, 50];

/** The authored angles of the digits an emblem poses freely. */
export const EMBLEM_DIGIT_POSES: Readonly<
  Record<IAutoMovieMotionHumanHandShape.Emblem, readonly IAutoMovieMotionHumanHandSequencePose[]>
> = {
  thumbUp: [
    posedDigit("thumb", OPEN),
    posedDigit("index", CURLED),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  ok: [
    posedDigit("thumb", [25, 45, 45]),
    posedDigit("middle", OPEN),
    posedDigit("ring", OPEN, -4),
    posedDigit("little", OPEN, -8),
  ],
  victory: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN, 10),
    posedDigit("middle", OPEN, -10),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  crossed: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN, -6),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  count1: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  count2: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN, 6),
    posedDigit("middle", OPEN, -6),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  count3: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN, 6),
    posedDigit("middle", OPEN),
    posedDigit("ring", OPEN, -6),
    posedDigit("little", CURLED),
  ],
  count4: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN, 6),
    posedDigit("middle", OPEN),
    posedDigit("ring", OPEN),
    posedDigit("little", OPEN, -6),
  ],
  count5: [
    posedDigit("thumb", OPEN),
    posedDigit("index", OPEN, 8),
    posedDigit("middle", OPEN),
    posedDigit("ring", OPEN),
    posedDigit("little", OPEN, -8),
  ],
  snap: [
    posedDigit("thumb", [25, 35, 35]),
    posedDigit("index", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  quotes: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", [30, 70, 50]),
    posedDigit("middle", [30, 70, 50]),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  claw: [
    posedDigit("thumb", [20, 40, 40]),
    posedDigit("index", [30, 80, 60], 10),
    posedDigit("middle", [30, 80, 60]),
    posedDigit("ring", [30, 80, 60], -5),
    posedDigit("little", [30, 80, 60], -10),
  ],
  horns: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", OPEN),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", OPEN),
  ],
  fingerGun: [
    posedDigit("thumb", OPEN),
    posedDigit("index", OPEN),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  fingerHeart: [
    posedDigit("index", [30, 45, 30]),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  shaka: [
    posedDigit("thumb", OPEN),
    posedDigit("index", CURLED),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", OPEN, -10),
  ],
  pinkyExtended: [
    posedDigit("thumb", THUMB_FOLDED),
    posedDigit("index", CURLED),
    posedDigit("middle", CURLED),
    posedDigit("ring", CURLED),
    posedDigit("little", OPEN),
  ],
  vulcan: [
    posedDigit("thumb", OPEN),
    posedDigit("index", OPEN),
    posedDigit("middle", OPEN, 8),
    posedDigit("ring", OPEN, -8),
    posedDigit("little", OPEN),
  ],
  moneyRub: [
    posedDigit("index", [45, 50, 30]),
    posedDigit("ring", CURLED),
    posedDigit("little", CURLED),
  ],
  saluteFlat: [
    posedDigit("thumb", [0, 10, 0]),
    posedDigit("index", OPEN),
    posedDigit("middle", OPEN),
    posedDigit("ring", OPEN),
    posedDigit("little", OPEN),
  ],
  chefKiss: [posedDigit("thumb", [25, 35, 20])],
};
