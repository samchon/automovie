import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { applyXpbdPositionPair } from "./applyXpbdPositionPair";
import { pointXpbdPointCorrectionMatrix } from "./pointXpbdPointCorrectionMatrix";
import { solveXpbdCombinedMassMatrix } from "./solveXpbdCombinedMassMatrix";

/** Close a point-attachment gap as one linearized block. */
export function applyXpbdPointCorrection(
  first: AutoMovieCoreXpbdBody,
  second: AutoMovieCoreXpbdBody | null,
  d: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  const p: IAutoMovieVector3 | null = solveXpbdCombinedMassMatrix(
    pointXpbdPointCorrectionMatrix(first, armA),
    pointXpbdPointCorrectionMatrix(second, armB),
    d,
  );
  if (p !== null) applyXpbdPositionPair(first, second, p, armA, armB);
}
