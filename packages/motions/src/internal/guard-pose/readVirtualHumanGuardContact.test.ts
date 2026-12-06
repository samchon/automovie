import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanGuardStance } from "./readHumanGuardStance";
import { readVirtualHumanGuardContact } from "./readVirtualHumanGuardContact";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("readVirtualHumanGuardContact", () => {
  test("places the virtual target at shoulder height along the stance line at 0.9 arm length plus half shoulder half-width", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { at: { x: 1, y: 0, z: -2 }, yaw: 30 });
    const target = readVirtualHumanGuardContact(context);
    assert.equal(target.type, "world");
    const m = body.measure;
    const expectedRange: number = 0.9 * (m.upperArm + m.forearm) + 0.5 * m.shoulderHalfWidth;
    const line = readHumanGuardStance(context).line;
    const expected = AutoMovieEngineVector3.add(
      { x: context.entry.posture.root.x, y: m.shoulderHeight, z: context.entry.posture.root.z },
      AutoMovieEngineVector3.scale(line, expectedRange),
    );
    assert.ok(vclose(target.transform.position, expected, 1e-12));
    assert.deepEqual(target.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
  });
});
