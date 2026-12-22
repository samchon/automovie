import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IBlockedRoute } from "./IBlockedRoute";

const EXPECTED: string = "an unobstructed destination within the walkable floor";
const FIX: string = "Move the destination clear of obstacles and floor boundaries.";

/**
 * Report a way that cannot go on, as a finding and as a note at the place that blocks it.
 *
 * @param instance The ordinal of the action among its performer's plays of that program, from 1.
 * @param filmTime When the body comes to rest before it.
 */
export function blockedTravel(
  { requested, witness, reason }: IBlockedRoute, { performer, program }: Pick<Reader.IAction, "performer" | "program">,
  instance: number, filmTime: number,
): { finding: IAutoMovieCompilerFinding; note: Motion.IPlacedError } {
  return {
    finding: motionFinding("motion.travel", "reach", ["props", "path"], [requested.x, requested.y, requested.z], EXPECTED, reason, FIX),
    note: {
      domain: "motion", kind: "reach", severity: "error", performer, act: program, instance,
      path: "path", segments: [], sources: [], iterations: [], axis: "path",
      value: requested, feasible: null, expected: EXPECTED, reason, fix: FIX,
      location: { subject: performer, filmTime, point: witness },
    },
  };
}
