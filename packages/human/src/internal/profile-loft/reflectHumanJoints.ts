import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_JOINTS } from "./limb/HUMAN_SKIN_JOINTS";
import { matchHumanSides } from "./matchHumanSides";

type IJoints = Readonly<Record<string, AutoMovieVector3Tuple>>;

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
  const mirror: IJoints = Object.fromEntries(Object.entries(joints).map(([name, [x, y, z]]) => [otherSide(name), [0 - x, y, z]]));
  return HUMAN_SKIN_JOINTS.every((name) => !name.startsWith("left") || !mirror[name] || matchHumanSides(joints[name], mirror[name]))
    ? null : mirror;
}

function otherSide(name: string): string {
  if (name.startsWith("left")) return `right${name.slice(4)}`;
  return name.startsWith("right") ? `left${name.slice(5)}` : name;
}
