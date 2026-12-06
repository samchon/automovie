import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { displaceHumanHold } from "./displaceHumanHold";

const KEPT: IAutoMovieRigidTransform = {
  position: { x: 0.02, y: -0.05, z: 0.1 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
};

const MOVED: IAutoMovieRigidTransform = {
  position: { x: 0.3, y: 1.1, z: -0.4 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-50),
};

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12,
    `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`,
  );
}

describe("displaceHumanHold", () => {
  test("keeps the stored offset of a grip that is not displaced in the hand", () => {
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "cup",
      side: "right",
      start: 0,
      end: 2,
    };
    assert.equal(displaceHumanHold(grip, KEPT, 1), KEPT);
  });

  test("applies the stored offset first, then the displacement read at the instant", () => {
    const calls: unknown[][] = [];
    const reader = (): IAutoMovieRigidTransform => KEPT;
    const hand: IAutoMovieRigidTransform = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "cup",
      side: "left",
      start: 0,
      end: 2,
      hand: reader,
      inHand: (t, at, read) => {
        calls.push([t, at, read]);
        return MOVED;
      },
    };
    const shown = displaceHumanHold(grip, KEPT, 1.25, hand);
    assert.deepEqual(calls, [[1.25, hand, reader]]);
    const point = AutoMovieEngineRigidTransform.preparePoint(shown);
    for (const local of [
      { x: 0, y: 0, z: 0 },
      { x: 0.1, y: -0.2, z: 0.05 },
      { x: -1, y: 0.5, z: 2 },
    ])
      close(
        point(local),
        AutoMovieEngineRigidTransform.preparePoint(MOVED)(
          AutoMovieEngineRigidTransform.preparePoint(KEPT)(local),
        ),
      );
  });
});
