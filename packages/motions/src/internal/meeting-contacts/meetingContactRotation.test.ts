import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";

import { humanMeetingClaspForward } from "./humanMeetingClaspForward";
import { prepareHumanMeetingClaspRotation } from "./prepareHumanMeetingClaspRotation";
import { prepareHumanMeetingUpRotation } from "./prepareHumanMeetingUpRotation";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("meeting contact rotation", () => {
  it("turns local up onto parallel, opposite and oblique contact normals", () => {
    const rotation = prepareHumanMeetingUpRotation();
    const cases: readonly [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: 0, y: 3, z: 0 }, UP],
      [{ x: 0, y: -2, z: 0 }, { x: 0, y: -1, z: 0 }],
      [{ x: 3, y: 4, z: 0 }, { x: 0.6, y: 0.8, z: 0 }],
    ];

    for (const [normal, expected] of cases)
      assertVectorClose(AutoMovieEngineQuaternion.rotateVector(rotation(normal), UP), expected);
  });

  it("chooses opposite level finger directions for the two hands", () => {
    const normal: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
    assertVectorClose(humanMeetingClaspForward(normal, "right"), { x: -0.8, y: 0, z: 0.6 });
    assertVectorClose(humanMeetingClaspForward(normal, "left"), { x: 0.8, y: 0, z: -0.6 });
  });

  it("turns the fingers around the clasp normal while preserving the palm axis", () => {
    const normal: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const rotation = prepareHumanMeetingClaspRotation(normal, "right", 90);
    assertVectorClose(AutoMovieEngineQuaternion.rotateVector(rotation, UP), normal);
    assertVectorClose(
      AutoMovieEngineQuaternion.rotateVector(rotation, FORWARD),
      { x: 0, y: -1, z: 0 },
    );
  });
});

function assertVectorClose(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12);
}
