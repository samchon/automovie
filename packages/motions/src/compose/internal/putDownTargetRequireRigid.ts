import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { putDownTargetRigid } from "./putDownTargetRigid";

/*
 * Refuse malformed frames before rigid composition can normalize them.
 */
export function putDownTargetRequireRigid(
  frame: IAutoMovieRigidTransform,
  name: string,
  seconds: number,
): void {
  if (!putDownTargetRigid(frame))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "onto",
      value: name,
      reason: `${name} has a non-rigid frame at ${seconds} s`,
      fix: "give the prop or socket a position and a unit rotation",
    });
}
