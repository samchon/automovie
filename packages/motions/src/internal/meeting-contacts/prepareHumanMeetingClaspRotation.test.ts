import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanMeetingClaspRotation } from "./prepareHumanMeetingClaspRotation";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12,
    `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`,
  );
}

describe("prepareHumanMeetingClaspRotation", () => {
  test("lays the palm on the normal and the fingers level across it at no turn", () => {
    // Normal +x: the right hand's fingers point along +z, so its local x
    // (cross(normal, fingers)) points down.
    const q: IAutoMovieQuaternion = prepareHumanMeetingClaspRotation(X, "right", 0);
    close(AutoMovieEngineQuaternion.rotateVector(q, UP), X);
    close(AutoMovieEngineQuaternion.rotateVector(q, FORWARD), { x: 0, y: 0, z: 1 });
    close(AutoMovieEngineQuaternion.rotateVector(q, X), { x: 0, y: -1, z: 0 });
  });

  test("turns the fingers about the normal by the right-hand rule and keeps the palm", () => {
    // +z turned 90 degrees about +x is -y; 180 degrees, -z.
    for (const [turn, fingers] of [
      [90, { x: 0, y: -1, z: 0 }],
      [180, { x: 0, y: 0, z: -1 }],
      [-90, { x: 0, y: 1, z: 0 }],
    ] as const) {
      const q: IAutoMovieQuaternion = prepareHumanMeetingClaspRotation(X, "right", turn);
      close(AutoMovieEngineQuaternion.rotateVector(q, UP), X);
      close(AutoMovieEngineQuaternion.rotateVector(q, FORWARD), fingers);
    }
  });

  test("gives the left hand the mirrored fingers on the same normal", () => {
    const right = prepareHumanMeetingClaspRotation(X, "right", 0);
    const left = prepareHumanMeetingClaspRotation(X, "left", 0);
    const fingers = AutoMovieEngineQuaternion.rotateVector(right, FORWARD);
    const mirrored = AutoMovieEngineQuaternion.rotateVector(left, FORWARD);
    close(mirrored, { x: -fingers.x, y: -fingers.y, z: -fingers.z });
    close(AutoMovieEngineQuaternion.rotateVector(left, UP), X);
  });

  test("returns a rotation: lengths and the frame's handedness are kept", () => {
    const normal: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
    for (const turn of [-45, -7.5, 0, 22.5, 45]) {
      const q: IAutoMovieQuaternion = prepareHumanMeetingClaspRotation(normal, "right", turn);
      assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-12);
      close(AutoMovieEngineQuaternion.rotateVector(q, UP), normal);
    }
  });
});
