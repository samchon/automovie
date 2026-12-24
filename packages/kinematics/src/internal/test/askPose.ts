import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { stateBodies } from "./stateBodies";

/**
 * Ask the pose at the first second of stated bodies, with all their wishes and all that can
 * move in one part and equal costs. Nothing else is given unless it is named.
 */
export function askPose({ staging, seconds, pose, unknowns }: stateBodies.IStated, more: Partial<AutoMovieKinematicsPoseSolve.IProps> = {}): AutoMovieKinematicsPoseSolve.IProps {
  const part: IAutoMovieResolvedPart = more.part ?? {
    statements: Int32Array.from(staging.statements.flatMap(({ rank }, number) => (rank === null ? [] : [number]))), unknowns, after: new Int32Array(),
  };
  const freedoms: number = part.unknowns.reduce((sum, { root, coordinates }) => sum + (root ? 6 : 0) + coordinates.length, 0);
  return {
    staging, seconds, part, near: pose, second: seconds[0]!, side: "right", costs: new Float64Array(freedoms).fill(1), guess: null, kept: [], ways: [], moved: [],
    solids: null, bases: null, habits: new Int32Array(), masses: [], reach: null, rates: null, rounds: 60, ...more,
  };
}
