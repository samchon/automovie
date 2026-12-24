import { AutoMovieGeometryHumanoidRomOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieSkeleton } from "@automovie/interface";

import { createTestBody } from "./createTestBody";
import type { ITestBody } from "./ITestBody";
import type { ITestJoint } from "./ITestJoint";

const BARE: ITestBody = createTestBody("person", [
  joint("hips", null, 0, 1, 0),
  joint("spine", "hips", 0, 0.2, 0),
  joint("chest", "spine", 0, 0.2, 0),
  joint("neck", "chest", 0, 0.2, 0),
  joint("head", "neck", 0, 0.1, 0),
  joint("leftUpperArm", "chest", 0.2, 0, 0),
  joint("leftLowerArm", "leftUpperArm", 0.3, 0, 0),
  joint("leftHand", "leftLowerArm", 0.25, 0, 0),
  joint("rightUpperArm", "chest", -0.2, 0, 0),
  joint("rightLowerArm", "rightUpperArm", -0.3, 0, 0),
  joint("rightHand", "rightLowerArm", -0.25, 0, 0),
  joint("leftUpperLeg", "hips", 0.1, -0.1, 0),
  joint("leftLowerLeg", "leftUpperLeg", 0, -0.4, 0),
  joint("leftFoot", "leftLowerLeg", 0, -0.4, 0),
  joint("rightUpperLeg", "hips", -0.1, -0.1, 0),
  joint("rightLowerLeg", "rightUpperLeg", 0, -0.4, 0),
  joint("rightFoot", "rightLowerLeg", 0, -0.4, 0),
], [
  ["hips"],
  ["spine", "chest"],
  ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  ["neck", "head"],
  ["leftUpperArm", "leftLowerArm", "leftHand"],
  ["rightUpperArm", "rightLowerArm", "rightHand"],
]);

/**
 * A person with straight arms held out to the sides, facing +Z, the left at +X.
 *
 * The joints have round lengths, not those of a measured person, so that a
 * place can be worked out by hand. They state the ranges and axes of a person.
 */
export const TEST_PERSON: ITestBody = {
  ...BARE,
  skeleton: (): IAutoMovieSkeleton =>
    AutoMovieGeometryHumanoidRomOperations.stateHumanoid(BARE.skeleton()),
};

function joint(
  name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, x: number, y: number, z: number,
): ITestJoint {
  return { name, parent, at: [x, y, z], constraint: null, slot: name };
}
