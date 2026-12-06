import type { IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareReadSwingTwist } from "./prepareReadSwingTwist";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function near(actual: number, expected: number, tolerance: number = 1e-8): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}, received ${actual}`);
}

// An x swing after a z twist: the swung z direction does not depend on the twist.
function rotation(swing: number, twist: number): IAutoMovieQuaternion {
  const f: number = (swing * Math.PI) / 360;
  const t: number = (twist * Math.PI) / 360;
  return {
    x: Math.sin(f) * Math.cos(t),
    y: -Math.sin(f) * Math.sin(t),
    z: Math.cos(f) * Math.sin(t),
    w: Math.cos(f) * Math.cos(t),
  };
}

describe("prepareReadSwingTwist", () => {
  test("reads the swung direction, swing and clinical twist of either quaternion sign", () => {
    // Clinical twist through the frame: -1 * 30 + 10 = -20.
    const read = prepareReadSwingTwist({ axes: AXES, frame: { twist: { sign: -1, neutral: 10 } } });
    const q: IAutoMovieQuaternion = rotation(60, 30);
    for (const reading of [read(q), read({ x: -q.x, y: -q.y, z: -q.z, w: -q.w })]) {
      // Rx(60) carries +z to (0, -sin 60, cos 60).
      near(reading.direction.x, 0);
      near(reading.direction.y, -Math.sqrt(3) / 2);
      near(reading.direction.z, 0.5);
      near(reading.swing, 60);
      near(reading.twist, -20);
    }
  });

  test("returns a fresh direction for every reading", () => {
    const read = prepareReadSwingTwist({ axes: AXES });
    const a = read(rotation(60, 30));
    a.direction.z = 99;
    near(read(rotation(60, 30)).direction.z, 0.5);
  });

  test("wraps the clinical twist into one turn about the frame's neutral", () => {
    const read = prepareReadSwingTwist({ axes: AXES, frame: { twist: { sign: -1, neutral: 10 } } });
    for (const [raw, clinical] of [[-169, 179], [-170, -180], [-171, -179]] as const) near(read(rotation(0, raw)).twist, clinical);
  });

  test("refuses a zero flexion axis when prepared", () => {
    assert.throws(() => prepareReadSwingTwist({ axes: { ...AXES, flexion: { x: 0, y: 0, z: 0 } } }), /flexion/);
  });
});
