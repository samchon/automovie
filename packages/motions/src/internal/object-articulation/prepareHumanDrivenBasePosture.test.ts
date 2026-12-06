import type { IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareHumanDrivenBasePosture } from "./prepareHumanDrivenBasePosture";

describe("prepareHumanDrivenBasePosture", () => {
  test("lays independent root tracks over the entry posture and returns undefined for overlays or input-coupled roots", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const rootTrack: IAutoMovieMotionHumanPreparedRoot = {
      type: "root",
      start: 0,
      end: 2.0,
      position: {
        times: [0, 2.0],
        width: 3,
        degree: 1,
        coefficients: [0, 0.5, context.entry.posture.root.y, 0, 0, 1.0],
      },
      rotation: {
        times: [0, 2.0],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
    };
    const baseMotion = {
      end: 2.0,
      tracks: [rootTrack],
      inputs: [],
      contacts: [],
      events: [],
      defaults: [],
      drives: [],
      limits: [],
      pose: () => context.entry.pose,
    };

    const read = prepareHumanDrivenBasePosture({ context, motion: baseMotion })!;
    assert.ok(
      vclose(
        read(1.0).root,
        { x: 0.5, y: context.entry.posture.root.y, z: 1.0 },
        1e-9,
      ),
    );

    assert.equal(
      prepareHumanDrivenBasePosture({
        context,
        motion: { ...baseMotion, overlay: true },
      }),
      undefined,
    );
    assert.equal(
      prepareHumanDrivenBasePosture({
        context,
        motion: {
          ...baseMotion,
          tracks: [{ ...rootTrack, source: 0 }],
        },
      }),
      undefined,
    );
  });
});
