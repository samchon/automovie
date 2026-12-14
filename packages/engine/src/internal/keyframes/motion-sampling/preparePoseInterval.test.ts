import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePose } from "@automovie/interface";

import { prepareJointIndex } from "./prepareJointIndex";
import { preparePoseInterval } from "./preparePoseInterval";

describe("preparePoseInterval", () => {
  test("interpolates compression in metres with an omitted side at rest", () => {
    const rest: IAutoMoviePose = { skeleton: "human", root: null, joints: [] };
    const pressed: IAutoMoviePose = { ...rest, compression: 0.04 };
    const press: ReturnType<typeof preparePoseInterval> = preparePoseInterval(
      "human",
      prepareJointIndex(rest),
      prepareJointIndex(pressed),
    );
    const release: ReturnType<typeof preparePoseInterval> = preparePoseInterval(
      "human",
      prepareJointIndex(pressed),
      prepareJointIndex(rest),
    );
    pressed.compression = 0.02;
    const lighter: ReturnType<typeof preparePoseInterval> = preparePoseInterval(
      "human",
      prepareJointIndex(rest),
      prepareJointIndex(pressed),
    );
    // A quarter of the way into a 40 mm stroke, 10 mm has moved.
    assert.ok(nclose(press(0.25).compression!, 0.01, 1e-15));
    assert.ok(nclose(release(0.25).compression!, 0.03, 1e-15));
    assert.ok(nclose(lighter(0.25).compression!, 0.005, 1e-15));
    assert.ok(nclose(press(0.75).compression!, 0.03, 1e-15));
  });

  test("lerps each bone of either pose in first-seen order, an unset side at 0", () => {
    const from: IAutoMoviePose = {
      skeleton: "stale",
      root: null,
      joints: [
        { bone: "neck", flexion: 10, abduction: null, twist: null },
        { bone: "neck", flexion: 30, abduction: null, twist: 4 },
      ],
    };
    const to: IAutoMoviePose = {
      skeleton: "stale",
      root: null,
      joints: [{ bone: "head", flexion: 8, abduction: null, twist: null }],
    };
    // The neck lerps from its last record to nothing; the head from nothing.
    assert.deepEqual(preparePoseInterval("human", prepareJointIndex(from), prepareJointIndex(to))(0.25), {
      skeleton: "human",
      root: null,
      joints: [
        { bone: "neck", flexion: 22.5, abduction: null, twist: 3 },
        { bone: "head", flexion: 2, abduction: null, twist: null },
      ],
    });
  });
});
