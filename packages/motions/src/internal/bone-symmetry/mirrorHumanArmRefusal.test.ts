import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHumanArmRefusal } from "./mirrorHumanArmRefusal";

describe("mirrorHumanArmRefusal", () => {
  test("names the other side in the reason and the fix, in either case, and keeps everything else", () => {
    const refusal: AutoMovieMotionHumanRefusal = new AutoMovieMotionHumanRefusal({
      kind: "reach",
      performer: "ann",
      act: "wave",
      instance: 2,
      axis: "leftHand",
      value: 0.4,
      reason: "the left hand misses the right shoulder by 40 mm; Left arm locked",
      fix: "move the Right shoulder toward the left hand",
    });
    const mirrored: AutoMovieMotionHumanRefusal = mirrorHumanArmRefusal(refusal);
    assert.equal(mirrored.reason, "the right hand misses the left shoulder by 40 mm; Right arm locked");
    assert.equal(mirrored.fix, "move the Left shoulder toward the right hand");
    assert.equal(mirrored.kind, "reach");
    assert.equal(mirrored.performer, "ann");
    assert.equal(mirrored.act, "wave");
    assert.equal(mirrored.instance, 2);
    assert.equal(mirrored.axis, "leftHand");
    assert.equal(mirrored.value, 0.4);
  });

  test("reads back the author's refusal when mirrored twice", () => {
    const refusal: AutoMovieMotionHumanRefusal = new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "side",
      value: "left",
      reason: "the left wrist leaves its range",
      fix: "lower the Left elbow",
    });
    const twice: AutoMovieMotionHumanRefusal = mirrorHumanArmRefusal(mirrorHumanArmRefusal(refusal));
    assert.equal(twice.reason, refusal.reason);
    assert.equal(twice.fix, refusal.fix);
    assert.equal(twice.performer, refusal.performer);
    assert.equal(twice.instance, refusal.instance);
  });
});
