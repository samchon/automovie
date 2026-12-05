import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import { prepareFootwearGraspMaterial } from "./prepareFootwearGraspMaterial";
import { prepareFootwearGraspWrist } from "./prepareFootwearGraspWrist";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieRigidTransform = {
  position: zero,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareFootwearGraspMaterial", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, {
    id: "m1-heel-material",
    mass: 75,
  });
  const body = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  // A heel counter's outer wall, 12 mm thick, standing on a sole.
  const wall = box("upper", 0.0675, 0.0345, 0, 0.006, 0.0225, 0.182);
  const target: IAutoMovieMotionHumanGrasp.ITarget = {
    point: { x: 0.0675, y: 0.057, z: -0.155 },
    approach: { x: -1, y: 0, z: 0 },
    axis: { x: 0, y: -1, z: 0 },
    width: 0.012,
    grip: "precision",
    colliders: [{ shape: wall, frame: identity }],
  };
  // The palm laid on the wall's outside and the pinch closed there.
  const wrist: IAutoMovieMotionHumanHand.IWrist = prepareFootwearGraspWrist(
    body,
    "left",
    target,
  )(prepareHumanGraspHand(body, "left")(target));
  const closed = prepareCloseHumanGrip(body, "left", "precision")(
    wrist,
    target.colliders,
  ).joints;
  const read = prepareFootwearGraspMaterial(body, "left", target.colliders);

  it("admits the closed pinch whose thumb and index rest on the wall", () => {
    assert.equal(read(wrist, closed), true);
  });

  it("refuses a hand pushed into the wall", () => {
    // 10 mm inward along the approach puts the palm inside the material.
    const pushed: IAutoMovieMotionHumanHand.IWrist = {
      point: AutoMovieEngineVector3.addScaled(wrist.point, target.approach, 0.01),
      rotation: wrist.rotation,
    };
    assert.equal(read(pushed, closed), false);
  });

  it("refuses open fingers that touch the wall with neither pad", () => {
    assert.equal(read(wrist, {}), false);
  });
});

function box(
  id: string,
  x: number,
  y: number,
  z: number,
  halfX: number,
  halfY: number,
  halfZ: number,
): IAutoMoviePhysicalShape {
  return {
    kind: "box",
    id,
    material: "rigid",
    transform: { ...identity, position: { x, y, z } },
    halfExtents: { x: halfX, y: halfY, z: halfZ },
  };
}
