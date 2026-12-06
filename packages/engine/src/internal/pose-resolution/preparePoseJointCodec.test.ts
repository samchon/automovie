import type { IAutoMovieBone, IAutoMovieJointConstraint, IAutoMovieTransform } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseJointCodec } from "./preparePoseJointCodec";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  properties: Partial<Pick<IAutoMovieBone, "axes" | "constraint">> = {},
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint: null, ...properties };
}

describe("pose joint channels", () => {

  test("uses each bone's frame and distinguishes ball channels from locked axes", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: { min: -90, max: 90 },
      abduction: { min: -90, max: 90 },
      twist: { min: -90, max: 90 },
    };
    const { hips, spine, leftLowerLeg } = BONE_INDEX;
    const codec = preparePoseJointCodec({
      skeleton: {
        id: "channels",
        bones: [
          bone("hips", null, { constraint }),
          bone("spine", "hips", {
            constraint: { ...constraint, twist: { min: 0, max: 0 } },
          }),
        ],
      },
      restFrames: { hips: { flexion: { sign: -1, neutral: 10 } } },
    });
    const quarterTurn = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const angles = codec.angles(hips, quarterTurn);
    assert.ok(Math.abs(angles[0] + 80) <= 1e-9);
    assert.ok(Math.abs(angles[1]) <= 1e-9);
    assert.ok(Math.abs(angles[2]) <= 1e-9);
    const rotation = codec.rotation(hips, [-80, 0, 0]);
    assert.ok(Math.abs(rotation.x - quarterTurn.x) <= 1e-12);
    assert.ok(Math.abs(rotation.w - quarterTurn.w) <= 1e-12);
    assert.equal(codec.ball(hips), true);
    assert.equal(codec.ball(spine), false);
    assert.equal(
      preparePoseJointCodec().ball(leftLowerLeg),
      true,
    );
  });
});
