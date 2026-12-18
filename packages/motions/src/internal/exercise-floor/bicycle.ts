import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

/** The bicycle crunch's key: the trunk curled and turned toward the knee drawn in. */
export function bicycle(knee: AutoMovieHumanSide): IAutoMovieMotionHumanLieDown.IPose {
  const other: AutoMovieHumanSide = knee === "left" ? "right" : "left";
  const turn: number = knee === "left" ? -15 : 15;
  return {
    pitch: -90,
    roll: 0,
    joints: {
      spine: [25, 0, turn],
      chest: [20, 0, turn],
      neck: [25, 0, 0],
      [`${knee}UpperLeg`]: [100, 0, 0],
      [`${knee}LowerLeg`]: [100, 0, 0],
      [`${other}UpperLeg`]: [35, 0, 0],
      [`${other}LowerLeg`]: [10, 0, 0],
      leftUpperArm: [140, 60, 0],
      rightUpperArm: [140, 60, 0],
      leftLowerArm: [130, 0, 0],
      rightLowerArm: [130, 0, 0],
    },
  };
}
