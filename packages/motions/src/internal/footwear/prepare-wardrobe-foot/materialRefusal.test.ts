import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { materialRefusal } from "./materialRefusal";

describe("materialRefusal", () => {
  test("reports the excess in millimetres and the penetration at the time", () => {
    const refusal: AutoMovieMotionHumanRefusal = materialRefusal(
      { parts: "shoe/heel and leftFoot", gap: -0.0042, excess: 0.0032 },
      1.23456,
    );
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.axis, "material");
    assert.equal(refusal.value, 1_000 * 0.0032);
    assert.equal(refusal.feasible, null);
    assert.equal(
      refusal.reason,
      "the footwear path puts shoe/heel and leftFoot 4.2 mm into contact at 1.235 s",
    );
  });
});
