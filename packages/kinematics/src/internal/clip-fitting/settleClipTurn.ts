import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ClipFindingReport } from "./ClipFindingReport";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";

/** Bring a stated attitude to unit length. One without a direction is no turn. */
export function settleClipTurn(
  turn: IAutoMovieQuaternion,
  segments: readonly (string | number)[],
  tell: ClipFindingReport,
): IAutoMovieQuaternion {
  const length: number = AutoMovieGeometryMath.hypot(turn.x, turn.y, turn.z, turn.w);
  if (Math.abs(length - 1) <= UNIT_TOLERANCE) return turn;
  // The length of four components can overflow binary64.
  const isTurn: boolean = length !== 0 && length !== Infinity;
  tell(
    {
      kind: "range",
      segments,
      value: length,
      expected: `A quaternion of length 1 within ${UNIT_TOLERANCE}`,
      reason: isTurn
        ? `Its length is ${length}. It is brought to 1.`
        : `Its length is ${length}, so it names no attitude and counts as no turn.`,
      fix: "Bring it to unit length.",
    },
    isTurn ? "warning" : "error",
  );
  return isTurn ? AutoMovieGeometryQuaternion.normalize(turn) : AutoMovieGeometryQuaternion.identity();
}
