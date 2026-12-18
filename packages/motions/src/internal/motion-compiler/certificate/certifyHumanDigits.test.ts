import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { certifyHumanDigits } from "./certifyHumanDigits";

const INDEX: readonly AutoMovieHumanoidBone[] = [
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
];
const MIDDLE: readonly AutoMovieHumanoidBone[] = [
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
];

describe("certifyHumanDigits", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("certifies two fingers that curl together", () => {
    const tracks = [...curl(INDEX, 0), ...curl(MIDDLE, 0)];
    const proof = certify(tracks);
    assert.ok(proof.success, JSON.stringify(proof));
  });

  test("refuses fingers that pass through one another between clear keys", () => {
    // One sign of the spread parts the two fingers and the other crosses them.
    const proofs = [20, -20].map((apart) =>
      certify([...curl(INDEX, apart), ...curl(MIDDLE, -apart)]),
    );
    const refused = proofs.filter((proof) => !proof.success);
    assert.equal(refused.length, 1);
    const [crossed] = refused;
    assert.ok(crossed !== undefined && !crossed.success);
    const value = Number(crossed.errors[0]!.value);
    assert.ok(value > 0 && value < 1, `${value}`);
  });

  /** Curl a digit while it spreads to an angle and returns. */
  function curl(
    bones: readonly AutoMovieHumanoidBone[],
    spread: number,
  ): IAutoMovieMotionHumanPreparedJoint[] {
    return bones.map((bone, index) =>
      prepareHumanJointTrack({
        bone,
        start: 0,
        end: 1,
        blend: "replace",
        angles: [0, 0.5, 1].map((time) => ({
          type: "stop" as const,
          time,
          value: {
            x: time * 25,
            y: index === 0 && time === 0.5 ? spread : 0,
            z: 0,
          },
        })),
      }),
    );
  }

  function certify(tracks: readonly IAutoMovieMotionHumanPreparedJoint[]) {
    return certifyHumanDigits(
      motionActionContext(body, {}),
      [INDEX, MIDDLE],
      tracks,
      0,
      1,
      0.002,
    );
  }
});
