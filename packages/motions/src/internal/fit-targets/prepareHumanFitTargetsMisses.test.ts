import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsMisses } from "./prepareHumanFitTargetsMisses";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanFitTargetsMisses", () => {
  test("reports exact signed axis misses, ball excess beyond bound, and rotation errors in radians", () => {
    const reading: IHumanFitTargetsReading = {
      points: [{ x: 1.3, y: 0.6, z: 0 }],
      turns: [AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90)],
      bones: [],
    };

    // Axis subset ["x", "y"] against goal (1, 0.2, 0) -> [0.3, 0.4].
    const exact = prepareHumanFitTargetsMisses(
      { bone: "rightHand", goal: { x: 1, y: 0.2, z: 0 }, axes: ["x", "y"] },
      0,
    )(reading);
    assert.equal(exact.length, 2);
    assert.ok(nclose(exact[0]!, 0.3, 1e-12));
    assert.ok(nclose(exact[1]!, 0.4, 1e-12));

    // Distance = hypot(0.3, 0.4) = 0.5; with bound 0.2 -> excess 0.3; with bound 0.6 -> 0.
    const outside = prepareHumanFitTargetsMisses(
      { bone: "rightHand", goal: { x: 1, y: 0.2, z: 0 }, bound: 0.2 },
      0,
    )(reading);
    assert.equal(outside.length, 1);
    assert.ok(nclose(outside[0]!, 0.3, 1e-12));

    const inside = prepareHumanFitTargetsMisses(
      { bone: "rightHand", goal: { x: 1, y: 0.2, z: 0 }, bound: 0.6 },
      0,
    )(reading);
    assert.deepEqual(inside, [0]);

    // Adding identity rotation target appends 3 rotation error components with magnitude pi/2.
    const withRot = prepareHumanFitTargetsMisses(
      {
        bone: "rightHand",
        goal: { x: 1, y: 0.2, z: 0 },
        bound: 0.6,
        rotation: ID,
      },
      0,
    )(reading);
    assert.equal(withRot.length, 4);
    assert.equal(withRot[0], 0);
    assert.ok(
      nclose(Math.hypot(withRot[1]!, withRot[2]!, withRot[3]!), Math.PI / 2, 1e-12),
    );
  });
});
