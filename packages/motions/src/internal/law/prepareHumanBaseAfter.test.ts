import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanBaseAfter } from "./prepareHumanBaseAfter";

const foot: IAutoMovieMotionHumanEntryState.ISupport = {
  part: "leftFoot",
  kind: "plant",
  support: { kind: "ground" },
};
const shin: IAutoMovieMotionHumanEntryState.ISupport = {
  part: "rightLowerLeg",
  kind: "bear",
  support: { kind: "ground" },
};
const palm: IAutoMovieMotionHumanEntryState.ISupport = {
  part: "leftHand",
  kind: "bear",
  support: { kind: "ground" },
};
const back: IAutoMovieMotionHumanEntryState.ISupport = {
  part: "back",
  kind: "lie",
  support: { kind: "ground" },
};
const seat: IAutoMovieMotionHumanEntryState.ISupport = {
  part: "seat",
  kind: "seat",
  support: { kind: "prop", subject: "bench" },
};
const standing: IAutoMovieMotionHumanBase = { kind: "standing" };
const crouched: IAutoMovieMotionHumanBase = { kind: "crouched" };
const hanging: IAutoMovieMotionHumanBase = { kind: "hanging" };
const lying: IAutoMovieMotionHumanBase = { kind: "lying" };
const seated: IAutoMovieMotionHumanBase = {
  kind: "seated",
  seat: { at: { x: 1, y: 0.5, z: 0 }, yaw: 90 },
};

describe("prepareHumanBaseAfter", () => {
  test("reads the base the open supports show, a seat before a lie before a shin", () => {
    const after = prepareHumanBaseAfter({ declared: undefined });
    const cases: [
      readonly IAutoMovieMotionHumanEntryState.ISupport[],
      IAutoMovieMotionHumanBase.Kind,
    ][] = [
      [[shin, back, seat], "seated"],
      [[shin, back], "lying"],
      [[foot, shin], "kneeling"],
      // A bearing hand is no knee.
      [[foot, palm], "standing"],
      [[], "standing"],
    ];
    for (const [supports, kind] of cases)
      assert.equal(
        after({ entered: seated, ratio: 0.5, supports }).kind,
        kind,
      );
  });

  test("returns the declared base itself once the action ends, whatever the supports show", () => {
    const after = prepareHumanBaseAfter({ declared: hanging });
    for (const ratio of [1 - 1e-9, 1, 2])
      assert.equal(
        after({ entered: standing, ratio, supports: [back] }),
        hanging,
      );
    // Just short of the end the open supports still decide.
    assert.equal(
      after({ entered: crouched, ratio: 1 - 1e-8, supports: [back] }).kind,
      "lying",
    );
  });

  test("returns the declared base itself while the supports show its kind", () => {
    const after = prepareHumanBaseAfter({ declared: seated });
    assert.equal(
      after({ entered: standing, ratio: 0.5, supports: [shin, seat] }),
      seated,
    );
  });

  test("keeps the entered base itself when the supports show its kind", () => {
    const after = prepareHumanBaseAfter({ declared: hanging });
    assert.equal(
      after({ entered: standing, ratio: 0.5, supports: [foot] }),
      standing,
    );
  });

  test("keeps an undeclared base no contact shows while only the feet bear", () => {
    const after = prepareHumanBaseAfter({ declared: undefined });
    assert.equal(
      after({ entered: crouched, ratio: 0.5, supports: [foot] }),
      crouched,
    );
    // A declared base other than the one shown does not keep it.
    assert.deepEqual(
      prepareHumanBaseAfter({ declared: hanging })({
        entered: crouched,
        ratio: 0.5,
        supports: [foot],
      }),
      standing,
    );
  });

  test("stands a seated or lying entry up once only the feet bear", () => {
    const after = prepareHumanBaseAfter({ declared: undefined });
    for (const entered of [seated, lying])
      assert.deepEqual(
        after({ entered, ratio: 0.5, supports: [foot] }),
        standing,
      );
  });
});
