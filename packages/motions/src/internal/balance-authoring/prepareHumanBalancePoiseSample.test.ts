import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanBalancePoiseSample } from "./prepareHumanBalancePoiseSample";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanBalancePoiseSample", () => {
  test("projects the posture family's centre of mass along the axis relative to the reference point", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const standing: IAutoMovieMotionHumanPosture = context.entry.posture;

    const sample = prepareHumanBalancePoiseSample(context, {
      over: { x: 0, y: 0, z: 0 },
      axis: { x: 0, y: 0, z: 1 },
      posture: (ratio: number): IAutoMovieMotionHumanPosture => ({
        ...standing,
        root: { x: standing.root.x, y: standing.root.y, z: standing.root.z + 0.5 * ratio },
      }),
    });

    const at0 = sample(0);
    const atHalf = sample(0.5);
    const at1 = sample(1);
    assert.equal(at0.share, 0);
    assert.equal(atHalf.share, 0.5);
    assert.equal(at1.share, 1);
    // Rigidly translating the root by +0.5*ratio along +Z shifts COM projection by exactly +0.5*ratio.
    assert.ok(nclose(atHalf.distance - at0.distance, 0.25, 1e-12));
    assert.ok(nclose(at1.distance - at0.distance, 0.5, 1e-12));
  });
});
