import type { IAutoMoviePhysicalJointAxis } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAngle } from "./prepareAngle";

const AXIS: IAutoMoviePhysicalJointAxis = {
  axis: "y",
  minimum: -Math.PI,
  maximum: Math.PI,
  stiffness: 0,
  damping: 0,
  maximumTorque: 1,
  channel: "twist",
};

describe("prepareAngle", () => {
  it("reads the twist about the axis on either quaternion hemisphere", () => {
    // A 0.6 rad turn about Y is (0, sin 0.3, 0, cos 0.3); its negation is the
    // same rotation and must read the same angle.
    const read = prepareAngle(AXIS);
    const q = { x: 0, y: Math.sin(0.3), z: 0, w: Math.cos(0.3) };
    close(read(q), 0.6);
    close(read({ x: -q.x, y: -q.y, z: -q.z, w: -q.w }), 0.6);
    close(read({ x: 0, y: -Math.sin(0.3), z: 0, w: Math.cos(0.3) }), -0.6);
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-14, `${actual} vs ${expected}`);
}
