import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import { HUMAN_SKIN_JOINTS } from "./limb/HUMAN_SKIN_JOINTS";
import { matchHumanSides } from "./matchHumanSides";

/**
 * Joints of a person in a mirror, where the right side stands on the left.
 *
 * Every part of the skin is drawn as a left one. Drawn round these joints and
 * reflected again, it is the part of the right side.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns Null where the right joints of the skin are the reflections of the left ones.
 */
export function reflectHumanJoints(joints: IJoints): IJoints | null {
  const mirror: IJoints = Object.fromEntries(
    Object.entries(joints).map(([name, [x, y, z]]) => [
      swapSkinJointSide(name),
      [0 - x, y, z],
    ]),
  );
  return HUMAN_SKIN_JOINTS.every(
    (name) => HUMAN_JOINT_TABLE.get(name)?.side !== "left" || !mirror[name] || matchHumanSides(joints[name], mirror[name], "joint"),
  )
    ? null
    : mirror;
}

type IJoints = Readonly<Record<string, AutoMovieVector3Tuple>>;
