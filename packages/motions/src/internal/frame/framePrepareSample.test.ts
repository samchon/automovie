import type { IAutoMovieMotionHumanBody, IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { framePrepareSample } from "./framePrepareSample";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("framePrepareSample", () => {
  test("returns the fixed world frame with zero velocity and linear velocity for a uniformly moving prop", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const fixedFrame: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: IDENTITY,
    };
    const context = motionActionContext(body, {});
    const fixedSample = framePrepareSample(context, {
      target: { type: "world", transform: fixedFrame },
    })(0.5);
    assert.ok(vclose(fixedSample.transform.position, fixedFrame.position, 1e-12));
    assert.ok(vclose(fixedSample.velocity, { x: 0, y: 0, z: 0 }, 1e-12));

    const movingContext = {
      ...context,
      prop: () => ({
        prop: {
          subject: "cart",
          frame: fixedFrame,
          points: {},
          affordances: [],
          shapes: [],
        },
        frame: (t: number): IAutoMovieRigidTransform => ({
          position: { x: 2 * t, y: 0, z: -0.5 * t },
          rotation: IDENTITY,
        }),
      }),
    };
    const movingSample = framePrepareSample(movingContext, {
      target: { type: "root", entity: "cart" },
    })(1.0);
    assert.ok(vclose(movingSample.transform.position, { x: 2, y: 0, z: -0.5 }, 1e-9));
    assert.ok(nclose(movingSample.velocity.x, 2, 1e-6));
    assert.ok(nclose(movingSample.velocity.z, -0.5, 1e-6));
  });
});
