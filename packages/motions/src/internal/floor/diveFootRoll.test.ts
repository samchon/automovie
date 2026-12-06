import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { diveFootRoll } from "./diveFootRoll";

describe("diveFootRoll", () => {
  const turned: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.12, y: 0.08, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(35),
  };
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const foot: IAutoMovieMotionHumanEntryState.IFoot = { ...turned, planted: true, velocity: still, acceleration: still, spin: still };

  test("keeps the ball fixed while the foot rolls about it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const roll = diveFootRoll({
      feet: { left: foot, right: foot },
      body,
      up: { x: 0, y: 1, z: 0 },
    })("left");
    const local: IAutoMovieVector3 = prepareHumanFootOffset(body, "left", "ball")();
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      turned.ankle,
      AutoMovieEngineQuaternion.rotateVector(turned.rotation, local),
    );
    for (const degrees of [0, 15, 40]) {
      const placed: IAutoMovieMotionHumanFoot.IPlacement = roll(degrees);
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        placed.ankle,
        AutoMovieEngineQuaternion.rotateVector(placed.rotation, local),
      );
      assert.ok(AutoMovieEngineVector3.distance(at, ball) <= 1e-12, `${degrees}`);
    }
  });

  test("turns the foot by the roll's angle about the axis across its heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const roll = diveFootRoll({
      feet: { left: foot, right: foot },
      body,
      up: { x: 0, y: 1, z: 0 },
    })("right");
    const placed: IAutoMovieMotionHumanFoot.IPlacement = roll(30);
    // The roll's axis lies on the floor across the 35-degree heading, so the
    // foot's own lateral axis keeps its direction.
    const across: IAutoMovieVector3 = { x: Math.cos((35 * Math.PI) / 180), y: 0, z: -Math.sin((35 * Math.PI) / 180) };
    const before: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turned.rotation, { x: 1, y: 0, z: 0 });
    const after: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(placed.rotation, { x: 1, y: 0, z: 0 });
    assert.ok(AutoMovieEngineVector3.distance(before, across) <= 1e-12);
    assert.ok(AutoMovieEngineVector3.distance(after, across) <= 1e-12);
    // The sole's forward axis pitches by exactly the roll.
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(Math.abs(forward.y) - Math.sin(Math.PI / 6)) <= 1e-12);
  });
});
