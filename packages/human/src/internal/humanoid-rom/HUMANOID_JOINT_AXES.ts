import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
} from "@automovie/interface";

import { HUMAN_PHALANGES } from "../model/HUMAN_PHALANGES";

export const HUMANOID_JOINT_AXES: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
> = (() => {
  const arm: IAutoMovieJointAxes = {
    flexion: { x: 0, y: 1, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 1, y: 0, z: 0 },
  };
  const slots: AutoMovieHumanoidBone[] = [
    "leftShoulder",
    "leftUpperArm",
    "leftLowerArm",
    "rightShoulder",
    "rightUpperArm",
    "rightLowerArm",
  ];
  // the humerus and the forearm turn about their own length beyond the swing
  const turning: IAutoMovieJointAxes = { ...arm, twistPlacement: "distal" };
  const table: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {};
  for (const s of slots)
    table[s] = s === "leftShoulder" || s === "rightShoulder" ? arm : turning;
  const hand: IAutoMovieJointAxes = {
    flexion: { x: 0, y: 0, z: 1 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 1, y: 0, z: 0 },
  };
  // the ring and little fingers abduct away from the middle finger, toward −Z
  const ulnar: IAutoMovieJointAxes = {
    ...hand,
    abduction: { x: 0, y: -1, z: 0 },
  };
  table.leftHand = hand;
  table.rightHand = hand;
  for (const { bone, spread } of HUMAN_PHALANGES.values())
    table[bone] = spread < 0 ? ulnar : hand;
  const forwardFlexing: AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "rightUpperLeg",
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ];
  for (const s of forwardFlexing)
    table[s] = {
      flexion: { x: -1, y: 0, z: 0 },
      abduction: { x: 0, y: 0, z: 1 },
      twist: { x: 0, y: 1, z: 0 },
      ...(s === "leftUpperLeg" || s === "rightUpperLeg"
        ? { rotationOrder: "flexion-abduction-twist" as const }
        : {}),
    };
  return table;
})();
