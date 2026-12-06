import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { BOW } from "./gesture-admit/BOW";
import { DEEPEST_BOW } from "./gesture-admit/DEEPEST_BOW";
import { gestureAdmit } from "./gestureAdmit";
import type { IGestureStrokeRhythm } from "./IGestureStrokeRhythm";

const RHYTHM: IGestureStrokeRhythm = { cycles: 3, period: "beat" };

describe("gestureAdmit", () => {
  test("takes the rhythm's cycles, no hold and the default bow when they are absent", () => {
    assert.deepEqual(gestureAdmit({ kind: "nod" }, RHYTHM), { cycles: 3, hold: 0, depth: BOW, sides: [] });
  });

  test("moves the named hand for a one-hand gesture, the right when none is named, and both for a two-hand one", () => {
    assert.deepEqual(gestureAdmit({ kind: "wave" }, RHYTHM).sides, ["right"]);
    assert.deepEqual(gestureAdmit({ kind: "wave", hand: "left" }, RHYTHM).sides, ["left"]);
    assert.deepEqual(gestureAdmit({ kind: "clap", hand: "left" }, RHYTHM).sides, ["left", "right"]);
  });

  test("admits a bow at its deepest and an authored count and hold", () => {
    assert.deepEqual(gestureAdmit({ kind: "bow", depth: DEEPEST_BOW, count: 2, hold: 0.5 }, RHYTHM), {
      cycles: 2,
      hold: 0.5,
      depth: DEEPEST_BOW,
      sides: [],
    });
  });

  test("refuses a fractional count, a negative hold, a bow past its deepest and a point without a target", () => {
    for (const [params, axis] of [
      [{ kind: "wave", count: 1.5 }, "count"],
      [{ kind: "wave", hold: -0.1 }, "hold"],
      [{ kind: "bow", depth: DEEPEST_BOW + 1 }, "depth"],
      [{ kind: "bow", depth: -1 }, "depth"],
      [{ kind: "point" }, "target"],
    ] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => gestureAdmit(params, RHYTHM));
      assert.equal(refusal?.axis, axis);
    }
  });
});
