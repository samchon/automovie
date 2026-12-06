import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { stepOverLanding } from "./stepOverLanding";

describe("stepOverLanding", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const framed = prepareHumanFrame({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 });

  function stepProp(width: number, depth: number, zCenter: number): IAutoMovieMotionHumanProp {
    return {
      subject: "curb",
      fixed: true,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      affordances: [
        {
          id: "top",
          kind: "surface",
          width,
          depth,
          frame: {
            translation: { x: 0, y: 0.18, z: zCenter },
            rotation: identity,
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
        },
      ],
    };
  }

  test("returns floor stride when onto is omitted and pulls over-long strides back onto the named surface", async () => {
    const body = await humanFixtureBody("m-average");
    const obstacle = { at: { x: 0, y: 0, z: 0.35 }, height: 0.18, depth: 0.1 };
    const floorCtx = motionActionContext(body, { obstacle });
    assert.deepEqual(
      stepOverLanding(floorCtx, framed, { left: 0.1, right: -0.1 }, 0.45, 0.72),
      { height: 0, z: 0.72 },
    );

    const reach = Math.max(
      prepareHumanFootOffset(body, "left", "toe")().z,
      prepareHumanFootOffset(body, "right", "toe")().z,
    );
    const surfaceCtx = motionActionContext(
      body,
      { obstacle, onto: { prop: "curb", point: "top" } },
      { props: [stepProp(0.8, 0.6, 0.7)] },
    );
    // Surface spans z in [0.4, 1.0]; stride 0.98 is pulled back to 1.0 - reach.
    const landed = stepOverLanding(
      surfaceCtx,
      framed,
      { left: 0.1, right: -0.1 },
      0.55,
      0.98,
    );
    assert.ok(nclose(landed.height, 0.18, 1e-12));
    assert.ok(nclose(landed.z, 1.0 - reach, 1e-12));
  });

  test("refuses a surface too narrow or shallow to hold both landing feet", async () => {
    const body = await humanFixtureBody("m-average");
    const narrowCtx = motionActionContext(
      body,
      {
        obstacle: { at: { x: 0, y: 0, z: 0.35 }, height: 0.18, depth: 0.1 },
        onto: { prop: "curb", point: "top" },
      },
      { props: [stepProp(0.12, 0.6, 0.7)] },
    );
    assert.throws(
      () =>
        stepOverLanding(
          narrowCtx,
          framed,
          { left: 0.12, right: -0.12 },
          0.55,
          0.7,
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "onto.point",
    );
  });
});
