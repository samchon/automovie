import type { IAutoMovieJointAxes, IAutoMovieQuaternion, IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISwivelJointRead } from "./ISwivelJointRead";
import { prepareSwivelJointReading } from "./prepareSwivelJointReading";

// A right-handed basis whose twist is +z.
const BASIS: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };

// The swivel turns the joint about +z: x goes to (cos s, sin s, 0).
function roll(swivel: number): IAutoMovieQuaternion {
  return { x: 0, y: 0, z: Math.sin((swivel * Math.PI) / 360), w: Math.cos((swivel * Math.PI) / 360) };
}

function near(actual: IAutoMovieSwivelArcs.ISinusoid, [a, b, c]: [number, number, number]): void {
  for (const [value, expected] of [[actual.a, a], [actual.b, b], [actual.c, c]] as const)
    assert.ok(Math.abs(value - expected) <= 1e-12, `received ${JSON.stringify(actual)}, expected ${[a, b, c]}`);
}

function outer(read: ISwivelJointRead): Extract<ISwivelJointRead, { type: "outer" }> {
  assert.equal(read.type, "outer");
  return read as Extract<ISwivelJointRead, { type: "outer" }>;
}

function middle(read: ISwivelJointRead): Extract<ISwivelJointRead, { type: "middle" }> {
  assert.equal(read.type, "middle");
  return read as Extract<ISwivelJointRead, { type: "middle" }>;
}

describe("prepareSwivelJointReading", () => {
  test("fits each proximal-twist reading as a sinusoid of the swivel", () => {
    const reading = prepareSwivelJointReading(BASIS)(roll);
    // Twist: y = sin s, x = cos s.
    const twist = outer(reading.twist);
    near(twist.y, [0, 0, 1]);
    near(twist.x, [0, 1, 0]);
    assert.equal(twist.turn, 1);
    // The twist axis stays put, so flexion reads y = 0, x = 1 and abduction a zero sine.
    const flexion = outer(reading.flexion);
    near(flexion.y, [0, 0, 0]);
    near(flexion.x, [1, 0, 0]);
    near(middle(reading.abduction).sine, [0, 0, 0]);
  });

  test("turns the twist reading by the basis handedness", () => {
    const reading = prepareSwivelJointReading({ ...BASIS, twist: { x: 0, y: 0, z: -1 } })(roll);
    const twist = outer(reading.twist);
    near(twist.y, [0, 0, 1]);
    near(twist.x, [0, 1, 0]);
    assert.equal(twist.turn, -1);
    assert.equal(outer(reading.flexion).turn, 1);
  });

  test("reads a distal twist with abduction outer and flexion middle", () => {
    const reading = prepareSwivelJointReading({ ...BASIS, twistPlacement: "distal" })(roll);
    near(middle(reading.flexion).sine, [0, 0, 0]);
    const abduction = outer(reading.abduction);
    near(abduction.y, [0, 0, 0]);
    near(abduction.x, [1, 0, 0]);
    const twist = outer(reading.twist);
    near(twist.y, [0, 0, 1]);
    near(twist.x, [0, 1, 0]);
  });

  test("reads the flexion-first order with abduction in the middle", () => {
    const reading = prepareSwivelJointReading({ ...BASIS, rotationOrder: "flexion-abduction-twist" })(roll);
    near(middle(reading.abduction).sine, [0, 0, 0]);
    const flexion = outer(reading.flexion);
    near(flexion.y, [0, 0, 0]);
    near(flexion.x, [1, 0, 0]);
    const twist = outer(reading.twist);
    near(twist.y, [0, 0, 1]);
    near(twist.x, [0, 1, 0]);
  });

  test("samples the rotation at swivels 0, 90 and 180 only", () => {
    const sampled: number[] = [];
    prepareSwivelJointReading(BASIS)((swivel: number): IAutoMovieQuaternion => {
      sampled.push(swivel);
      return roll(swivel);
    });
    assert.deepEqual(sampled, [0, 90, 180]);
  });
});
