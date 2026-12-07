import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareStep } from "./prepareStep";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

const ZERO_CURVE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 1],
  width: 3,
  degree: 0,
  coefficients: [0, 0, 0],
};

const ID_ROT_CURVE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 1],
  width: 4,
  degree: 0,
  coefficients: [0, 0, 0, 1],
};

describe("prepareStep", () => {
  test("returns undefined for prop tracks and unmatched goals tracks, and applies joint tracks over a posture", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.equal(
      prepareStep(
        body,
        {
          type: "prop",
          prop: "cup",
          start: 0,
          end: 1,
          position: ZERO_CURVE,
          rotation: ID_ROT_CURVE,
        },
        undefined,
        false,
      ),
      undefined,
    );
    assert.equal(
      prepareStep(
        body,
        { type: "goals", of: "base", slot: 0, start: 0, end: 1 },
        undefined,
        false,
      ),
      undefined,
    );

    const jointTrack = prepareHumanJointTrack({
      bone: "head",
      blend: "replace",
      start: 0,
      end: 1,
      angles: [
        { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
        { type: "stop", time: 1, value: { x: 20, y: 0, z: 0 } },
      ],
    });
    const lay = prepareStep(body, jointTrack, undefined, false);
    assert.ok(lay !== undefined);
    const posture = motionActionContext(body, {}).entry.posture;
    const out = lay(
      { posture: { ...posture, joints: { ...posture.joints } }, laid: [], closed: [] },
      1,
      [],
      undefined,
    );
    assert.ok(nclose(out.posture.joints.head![0], 20, 1e-9));
  });
});
