import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes } from "@automovie/interface";

import { prepareClinicalAxis } from "./prepareClinicalAxis";

const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("prepareClinicalAxis", (): void => {
  test("reads, immutably updates, selects basis directions, and maps clinical/rig angles for each axis", (): void => {
    const frame = {
      flexion: { neutral: 10, sign: -1 as const },
      abduction: { neutral: -5, sign: 1 as const },
      twist: { neutral: 0, sign: 1 as const },
    };
    const joint = { bone: "leftUpperArm" as const, flexion: 20, abduction: -15, twist: 30 };

    const flex = prepareClinicalAxis(frame, "flexion");
    assert.equal(flex.read(joint), 20);
    assert.equal(flex.direction(BASIS), BASIS.flexion);
    const movedFlex = flex.moved(joint, 45);
    assert.notEqual(movedFlex, joint);
    assert.equal(movedFlex.flexion, 45);
    assert.equal(movedFlex.abduction, -15);
    // rig(20) = -1 * (20 - 10) = -10, and clinical(-10) = 20.
    assert.equal(flex.rig(20), -10);
    assert.equal(flex.clinical(flex.rig(20)!), 20);

    const abd = prepareClinicalAxis(frame, "abduction");
    assert.equal(abd.read(joint), -15);
    assert.equal(abd.direction(BASIS), BASIS.abduction);
    assert.equal(abd.moved(joint, 5).abduction, 5);

    const twist = prepareClinicalAxis(frame, "twist");
    assert.equal(twist.read(joint), 30);
    assert.equal(twist.direction(BASIS), BASIS.twist);
    assert.equal(twist.moved(joint, -10).twist, -10);
  });
});
