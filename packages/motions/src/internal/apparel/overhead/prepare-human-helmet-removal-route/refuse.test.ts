import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("keeps the given class, axis and value with the helmet fix", () => {
    const refusal: AutoMovieMotionHumanRefusal = refuse(
      "base",
      "wearer",
      "ana",
      "the wearer moves during the removal",
    );
    assert.equal(refusal.kind, "base");
    assert.equal(refusal.axis, "wearer");
    assert.equal(refusal.value, "ana");
    assert.equal(refusal.reason, "the wearer moves during the removal");
    assert.equal(
      refusal.fix,
      "stage a rigid helmet with two reachable side walls on a still wearer",
    );
  });
});
