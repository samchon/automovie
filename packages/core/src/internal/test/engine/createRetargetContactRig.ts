import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** Straight limbs share a moving root. Feet start on the ground. */
export function createRetargetContactRig(id: string, arm: number): IAutoMovieSkeleton {
  function bone(
    name: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    x: number,
    y: number,
  ): IAutoMovieBone {
    return {
      bone: name, parent, constraint: null,
      rest: {
        translation: { x, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  }
  return {
    id,
    bones: [
      bone("hips", null, 0, 1),
      bone("leftUpperArm", "hips", 0.25, 0.5),
      bone("leftLowerArm", "leftUpperArm", 0, -arm / 2),
      bone("leftHand", "leftLowerArm", 0, -arm / 2),
      bone("rightUpperArm", "hips", -0.25, 0.5),
      bone("rightLowerArm", "rightUpperArm", 0, -arm / 2),
      bone("rightHand", "rightLowerArm", 0, -arm / 2),
      bone("leftUpperLeg", "hips", 0.125, 0),
      bone("leftLowerLeg", "leftUpperLeg", 0, -0.5),
      bone("leftFoot", "leftLowerLeg", 0, -0.5),
      bone("rightUpperLeg", "hips", -0.125, 0),
      bone("rightLowerLeg", "rightUpperLeg", 0, -0.5),
      bone("rightFoot", "rightLowerLeg", 0, -0.5),
    ],
  };
}
