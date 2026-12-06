import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { HumanHandFrameWorldBone } from "./HumanHandFrameWorldBone";
import { prepareReadHumanHandFrame } from "./prepareReadHumanHandFrame";

describe("prepareReadHumanHandFrame", () => {
  /** A quarter turn about Z maps (x, y, z) to (-y, x, z). */
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  /** A half turn about Y negates X and Z. */
  const halfY = { x: 0, y: 1, z: 0, w: 0 };

  const remapped = async (): Promise<IAutoMovieMotionHumanBody> => {
    const stored: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    return {
      ...stored,
      surfaces: {
        sockets: {
          ...stored.surfaces.sockets,
          palmRight: { ...stored.surfaces.sockets.palmRight, normal: { x: 0, y: 1, z: 0 } },
        },
        regions: {
          ...stored.surfaces.regions,
          indexTipRight: {
            bone: "rightMiddleDistal",
            point: { x: 0.01, y: -0.02, z: 0.03 },
            normal: { x: 0, y: 0, z: 1 },
          },
        },
      },
    };
  };

  const expectFrame = (
    frame: IAutoMovieMotionHumanHand.IFrame,
    expected: Record<keyof IAutoMovieMotionHumanHand.IFrame, IAutoMovieVector3>,
  ): void => {
    for (const key of ["point", "normal", "forward"] as const)
      assert.ok(vclose(frame[key], expected[key], 1e-9), `${key}: ${JSON.stringify(frame[key])}`);
  };

  test("carries a wrist offset on the hand's world bone and asks for that bone alone", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    let offsets: number = 0;
    const read = prepareReadHumanHandFrame(
      body,
      "right",
      "grip",
      () => {
        ++offsets;
        return {
          point: { x: 0.03, y: 0.02, z: 0.01 },
          normal: { x: 1, y: 0, z: 0 },
          forward: { x: 0, y: 1, z: 0 },
        };
      },
      false,
    );
    assert.deepEqual(read.requiredBones(), ["rightHand"]);
    const bones: (HumanHandFrameWorldBone | undefined)[] = [];
    bones[AutoMovieEngineBoneIndex.rightHand] = {
      worldPosition: { x: 1, y: 2, z: 3 },
      worldRotation: quarterZ,
    };
    expectFrame(read.read(bones), {
      point: { x: 0.98, y: 2.03, z: 3.01 },
      normal: { x: 0, y: 1, z: 0 },
      forward: { x: -1, y: 0, z: 0 },
    });
    read.read(bones);
    assert.equal(offsets, 1);
  });

  test("places a digit region on its declared bone and turns its forward with the wrist", async () => {
    const read = prepareReadHumanHandFrame(
      await remapped(),
      "right",
      "indexTip",
      () => assert.fail("a digit region reads no wrist offset"),
      true,
    );
    assert.deepEqual(read.requiredBones(), ["rightHand", "rightMiddleDistal"]);
    const bones: (HumanHandFrameWorldBone | undefined)[] = [];
    bones[AutoMovieEngineBoneIndex.rightHand] = {
      worldPosition: { x: 4, y: 5, z: 6 },
      worldRotation: quarterZ,
    };
    bones[AutoMovieEngineBoneIndex.rightMiddleDistal] = {
      worldPosition: { x: 7, y: 8, z: 9 },
      worldRotation: halfY,
    };
    expectFrame(read.read(bones), {
      point: { x: 6.99, y: 7.98, z: 8.97 },
      normal: { x: 0, y: 0, z: -1 },
      forward: { x: -1, y: 0, z: 0 },
    });
  });

  test("throws when a read lacks the digit's world bone", async () => {
    const read = prepareReadHumanHandFrame(
      await remapped(),
      "right",
      "indexTip",
      () => assert.fail("a digit region reads no wrist offset"),
      true,
    );
    const bones: (HumanHandFrameWorldBone | undefined)[] = [];
    bones[AutoMovieEngineBoneIndex.rightHand] = {
      worldPosition: { x: 4, y: 5, z: 6 },
      worldRotation: quarterZ,
    };
    assert.throws(() => read.read(bones));
  });

  test("refuses a digit region whose bone the body's rest pose lacks", async () => {
    const body: IAutoMovieMotionHumanBody = await remapped();
    const rest: (IAutoMovieVector3 | undefined)[] = body.rest.slice();
    rest[AutoMovieEngineBoneIndex.rightMiddleDistal] = undefined;
    assert.throws(
      () =>
        prepareReadHumanHandFrame(
          { ...body, rest },
          "right",
          "indexTip",
          () => assert.fail("a digit region reads no wrist offset"),
          true,
        ),
      { message: "Cannot prepare right indexTip: missing rightMiddleDistal bone" },
    );
  });
});
