import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { angularXpbdRotationCorrectionMatrix } from "./angularXpbdRotationCorrectionMatrix";
import { solveXpbdCombinedMassMatrix } from "./solveXpbdCombinedMassMatrix";
import { turnXpbdBody } from "./turnXpbdBody";

/** Close an angular gap as one linearized block. */
export function applyXpbdRotationCorrection(
  first: AutoMovieCoreXpbdBody,
  second: AutoMovieCoreXpbdBody | null,
  theta: IAutoMovieVector3,
): void {
  const p: IAutoMovieVector3 | null = solveXpbdCombinedMassMatrix(
    angularXpbdRotationCorrectionMatrix(first),
    angularXpbdRotationCorrectionMatrix(second),
    theta,
  );
  if (p === null) return;
  turnXpbdBody(first, first.frozenInverseInertia(p), 1);
  if (second !== null) turnXpbdBody(second, second.frozenInverseInertia(p), -1);
}
