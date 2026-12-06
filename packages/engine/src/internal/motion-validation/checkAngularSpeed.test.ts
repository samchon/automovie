import type {
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { checkAngularSpeed } from "./checkAngularSpeed";

function key(time: number, joints: IAutoMovieJointPose[]): IAutoMovieKeyframe {
  return {
    time,
    pose: {
      skeleton: "s",
      root: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints,
    },
    expression: null,
    easing: "linear",
    bezier: null,
  };
}

function motion(keys: IAutoMovieKeyframe[]): IAutoMovieMotion {
  return { id: "m", skeleton: "s", duration: 2, loop: "none", keyframes: keys };
}

function check(keys: IAutoMovieKeyframe[]) {
  const collector = new AutoMovieEngineViolationCollector();
  checkAngularSpeed(motion(keys), 1, "$k", collector);
  return collector.items;
}

describe("checkAngularSpeed", (): void => {
  test("900 deg/s exactly passes and the next degree fails", (): void => {
    const at = (flexion: number) =>
      check([
        key(0, [{ bone: "leftUpperArm", flexion: 0, abduction: null, twist: null }]),
        key(0.1, [{ bone: "leftUpperArm", flexion, abduction: null, twist: null }]),
      ]);
    assert.deepEqual(at(90), []);
    const [fault] = at(91);
    assert.equal(fault?.kind, "temporal");
    assert.equal(fault?.path, "$k.pose");
    assert.ok(Math.abs((fault?.value as number) - 910) < 1e-9);
  });

  test("a null axis reads as zero and each axis is judged on its own", (): void => {
    const found = check([
      key(0, [{ bone: "head", flexion: null, abduction: 0, twist: 0 }]),
      key(0.1, [{ bone: "head", flexion: 100, abduction: 0, twist: -100 }]),
    ]);
    assert.deepEqual(
      found.map((v) => v.expected.split(" ").slice(0, 2).join(" ")),
      ["head flexion", "head twist"],
    );
  });

  test("a joint missing from the prior key and a nonpositive dt are skipped", (): void => {
    assert.deepEqual(
      check([key(0, []), key(0.1, [{ bone: "head", flexion: 500, abduction: null, twist: null }])]),
      [],
    );
    assert.deepEqual(
      check([
        key(1, [{ bone: "head", flexion: 0, abduction: null, twist: null }]),
        key(1, [{ bone: "head", flexion: 500, abduction: null, twist: null }]),
      ]),
      [],
    );
  });
});
