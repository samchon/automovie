import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { atGripPoint } from "./atGripPoint";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = AutoMovieEngineQuaternion.identity();

describe("atGripPoint", () => {
  test("shifts only the chosen affordance along its local +X axis and overrides aperture without mutating the original", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const rot90Y = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const bar = testAffordance("bar", "handle", { x: 0, y: 1, z: 0 }, rot90Y, {
      aperture: 0.04,
    });
    const other = testAffordance("end", "surface", { x: 1, y: 1, z: 0 }, ID);
    const prop: IAutoMovieMotionHumanProp = {
      subject: "rail",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [bar, other],
      shapes: [],
    };
    const context = motionActionContext(body, {}, { props: [prop] });
    const reader = context.prop("rail");

    // 90 deg about +Y maps local +X (0.25, 0, 0) to (0, 0, -0.25).
    const bound = atGripPoint(context, reader, bar, 0.25, 0.06);
    const updated = bound.prop("rail").prop.affordances!;
    assert.ok(vclose(updated[0]!.frame.translation, { x: 0, y: 1, z: -0.25 }, 1e-12));
    assert.equal(updated[0]!.aperture, 0.06);
    assert.equal(updated[1], other);
    // Original prop remains untouched.
    assert.ok(vclose(bar.frame.translation, { x: 0, y: 1, z: 0 }, 1e-12));
  });
});
