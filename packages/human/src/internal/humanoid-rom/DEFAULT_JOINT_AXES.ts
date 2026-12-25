import type { IHumanJointAxes } from "./IHumanJointAxes";

/** The clinical axes of a joint along the axes of its bone, for a bone that no table names. */
export const DEFAULT_JOINT_AXES: IHumanJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 0, y: 1, z: 0 },
};
