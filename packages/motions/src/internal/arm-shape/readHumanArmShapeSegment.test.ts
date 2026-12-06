import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_SURFACE_PROBE } from "../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { ZERO } from "../reference-frames/ZERO";
import { readHumanArmShapeSegment } from "./readHumanArmShapeSegment";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function probe(
  owner: IAutoMovieMotionHumanArmGeometry.IFrameProbe["owner"],
): IAutoMovieMotionHumanArmGeometry.IFrameProbe {
  return { point: ZERO, owner, bone: "leftHand", segment: 0, corner: 0 };
}

const bounds: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry = {
  centre: ZERO,
  radius: 0,
};
// Collider probes owned by the forearm, the hand and the upper arm, in order.
const frame: IAutoMovieMotionHumanArmGeometry.IFrame = {
  reach: { upper: 0, lower: 0, hand: 0 },
  parent: { position: ZERO, rotation: IDENTITY },
  tip: ZERO,
  surface: [probe("lower"), probe("hand"), probe("upper")],
  bounds: { upper: bounds, lower: bounds, hand: bounds },
  related: [],
  resting: [],
  colliders: [],
  shapes: [],
  body: [],
};

describe("readHumanArmShapeSegment", () => {
  test("places the eight axis spheres along the arm, two, four and two", () => {
    assert.deepEqual(
      Array.from({ length: HUMAN_ARM_SURFACE_PROBE }, (_, k: number) =>
        readHumanArmShapeSegment(frame, k),
      ),
      [
        "upperArm",
        "upperArm",
        "lowerArm",
        "lowerArm",
        "lowerArm",
        "lowerArm",
        "hand",
        "hand",
      ],
    );
  });

  test("reads a collider probe's segment from its owner", () => {
    assert.deepEqual(
      [0, 1, 2].map((k: number) =>
        readHumanArmShapeSegment(frame, HUMAN_ARM_SURFACE_PROBE + k),
      ),
      ["lowerArm", "hand", "upperArm"],
    );
  });
});
