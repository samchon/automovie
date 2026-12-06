import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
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

    // Early in the punch, ahead share advances much faster than inward share while elbow clears flank.
    const early = path.state(0.25);
    assert.ok(early.position[1]! > 0.1);
    assert.ok(Math.abs(early.position[0]!) < early.position[1]!);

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
