import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanTimingSeconds } from "./humanTimingSeconds";

test("reads a named pause the same in every written form", () => {
  for (const pause of ["none", "brief", "beat", "long"] as const) {
    const named: number = humanTimingSeconds(pause);
    assert.equal(humanTimingSeconds({ type: "pause", pause }), named);
    assert.equal(humanTimingSeconds({ pause, scale: 1 }), named);
    assert.equal(humanTimingSeconds({ type: "scaledPause", pause, scale: 1 }), named);
  }
  assert.ok(
    humanTimingSeconds("none") < humanTimingSeconds("brief") &&
      humanTimingSeconds("brief") < humanTimingSeconds("beat") &&
      humanTimingSeconds("beat") < humanTimingSeconds("long"),
  );
});

test("scales a pause within [0.5, 1.5] and refuses beyond", () => {
  const beat: number = humanTimingSeconds("beat");
  assert.equal(humanTimingSeconds({ pause: "beat", scale: 0.5 }), beat * 0.5);
  assert.equal(humanTimingSeconds({ pause: "beat", scale: 1.5 }), beat * 1.5);
  for (const scale of [0.49, 1.51])
    assert.throws(
      () => humanTimingSeconds({ pause: "beat", scale }),
      AutoMovieMotionHumanRefusal,
      `${scale}`,
    );
});

test("passes explicit seconds through, refusing negative or unsourced ones", () => {
  assert.equal(humanTimingSeconds({ seconds: 0, source: "cue" }), 0);
  assert.equal(humanTimingSeconds({ type: "seconds", seconds: 0.73, source: "cue" }), 0.73);
  assert.throws(
    () => humanTimingSeconds({ seconds: -0.01, source: "cue" }),
    AutoMovieMotionHumanRefusal,
  );
  assert.throws(() => humanTimingSeconds({ seconds: 1, source: "  " }), AutoMovieMotionHumanRefusal);
});

test("reads a travel the same with or without its tag and grows with distance", () => {
  for (const distance of [0.1, 0.5, 1.2]) {
    assert.equal(
      humanTimingSeconds({ distance }),
      humanTimingSeconds({ type: "travel", distance }),
    );
    assert.equal(
      humanTimingSeconds({ distance, width: 0.05 }),
      humanTimingSeconds({ type: "travel", distance, width: 0.05 }),
    );
  }
  assert.ok(humanTimingSeconds({ distance: 0.2 }) < humanTimingSeconds({ distance: 1 }));
  // Reach-to-grasp time rises 0.65 ms per mm of object width (McIntosh et al. 2018).
  assert.ok(
    Math.abs(
      humanTimingSeconds({ distance: 0.5, width: 0.1 }) -
        humanTimingSeconds({ distance: 0.5, width: 0.01 }) -
        0.09 * 0.65,
    ) < 1e-12,
  );
});
