import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTargetGridHeight } from "../target-grid/prepareHumanTargetGridHeight";
import { prepareChokuZukiPath } from "./prepareChokuZukiPath";

describe("prepareChokuZukiPath", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("keeps inward share zero from chamber to chest-front crossing and finishes at [1, 1] at rest", () => {
    const path = prepareChokuZukiPath(body, { x: 0.04, y: -0.2, z: -0.05 });
    const start = path.state(0);
    const finish = path.state(1);

    assert.deepEqual(start.position, [0, 0]);
    assert.deepEqual(start.velocity, [0, 0]);
    assert.ok(nclose(finish.position[0]!, 1, 1e-12));
    assert.ok(nclose(finish.position[1]!, 1, 1e-12));
    assert.ok(nclose(finish.velocity[0]!, 0, 1e-12));
    assert.ok(nclose(finish.velocity[1]!, 0, 1e-12));

    // Before the chest-front crossing, the fist advances ahead without moving inward past 0,
    // passes cleanly through [0, crossing] at the crossing knot, and moves inward only afterward.
    const chamber = { x: 0.04, y: -0.2, z: -0.05 };
    const m = body.measure;
    const shoulder = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
    const across = chamber.x + Math.abs(shoulder.x);
    const up =
      prepareHumanTargetGridHeight(body)("chest") * m.stature -
      m.shoulderHeight -
      chamber.y;
    const forward = m.upperArm + m.forearm - shoulder.z - chamber.z;
    const crossing = Math.min(
      1,
      Math.max(
        0,
        (m.chestDepth / 2 + 2 * m.forearmRadius + m.forearm - chamber.z) /
          forward,
      ),
    );
    const along = Math.hypot(up, forward);
    const first = crossing * along;
    const second = Math.hypot(across, (1 - crossing) * along);
    const crossingTime = first / (first + second);

    const early = path.state(crossingTime * 0.4);
    assert.ok(early.position[1]! > 0.1);
    assert.ok(early.position[0]! <= 0);

    const atCrossing = path.state(crossingTime);
    assert.ok(nclose(atCrossing.position[0]!, 0, 1e-12));
    assert.ok(nclose(atCrossing.position[1]!, crossing, 1e-12));

    const late = path.state((crossingTime + 1) / 2);
    assert.ok(late.position[0]! > 0 && late.position[0]! < 1);
    assert.ok(late.position[1]! > crossing && late.position[1]! < 1);

    // When chamber already lies past the chest-front crossing, falls back to direct 2-knot quintic [u, u].
    const pastChest = prepareChokuZukiPath(body, {
      x: 0.04,
      y: 0,
      z: body.measure.upperArm + body.measure.forearm - 0.01,
    });
    const mid = pastChest.state(0.5);
    assert.ok(nclose(mid.position[0]!, 0.5, 1e-9));
    assert.ok(nclose(mid.position[1]!, 0.5, 1e-9));
  });
});
