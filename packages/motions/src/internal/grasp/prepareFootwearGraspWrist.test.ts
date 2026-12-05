import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import { prepareFootwearGraspWrist } from "./prepareFootwearGraspWrist";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieRigidTransform = {
  position: zero,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareFootwearGraspWrist", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, {
    id: "m1-heel-pinch",
    mass: 75,
  });
  const body = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  const leftWall = box("upper", 0.0675, 0.0345, 0, 0.006, 0.0225, 0.182);
  const sole = box("sole", 0, 0.006, 0, 0.0735, 0.006, 0.182);
  const heel = box("heel", 0, 0.0345, -0.176, 0.0615, 0.0225, 0.006);
  const target: IAutoMovieMotionHumanGrasp.ITarget = {
    point: { x: 0.0675, y: 0.057, z: -0.155 },
    approach: { x: -1, y: 0, z: 0 },
    axis: { x: 0, y: -1, z: 0 },
    width: 0.012,
    grip: "precision",
    colliders: [leftWall, sole, heel].map((shape) => ({
      shape,
      frame: identity,
    })),
  };
  const nominal = prepareHumanGraspHand(body, "left")(target);
  const palm = body.colliders.segments.find(({ bone }) => bone === "leftHand")!;
  const materialGap = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    palm.shapes[0]!,
    leftWall,
  );
  function palmFrame(wrist: typeof nominal): IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareCompose({
      position: wrist.point,
      rotation: wrist.rotation,
    })({ position: palm.offset, rotation: palm.rotation });
  }

  it("places the palm on the outside surface and keeps the heel pinch", () => {
    const read = prepareFootwearGraspWrist(body, "left", target);
    const corrected = read(nominal);

    assert.ok(materialGap(palmFrame(nominal), identity) < -0.005);
    assert.ok(Math.abs(materialGap(palmFrame(corrected), identity)) < 1e-12);
    assert.equal(corrected.rotation, nominal.rotation);
    assert.equal(corrected.point.y, nominal.point.y);
    assert.equal(corrected.point.z, nominal.point.z);
    assert.equal(read(corrected), corrected);
  });

  it("refuses a palm correction whose digits cannot pinch the material", () => {
    const position = AutoMovieEngineRigidTransform.preparePoint(
      palmFrame(nominal),
    )({ x: 0.015, y: 0, z: 0 });
    const obstruction: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "obstruction",
      material: "rigid",
      transform: { ...identity, position },
      radius: 0.008,
    };
    const read = prepareFootwearGraspWrist(body, "left", {
      ...target,
      colliders: [{ shape: obstruction, frame: identity }],
    });

    assert.throws(() => read(nominal), AutoMovieMotionHumanRefusal);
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
