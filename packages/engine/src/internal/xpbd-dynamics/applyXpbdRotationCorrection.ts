import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { turnXpbdBody } from "./turnXpbdBody";
import { solveXpbdCombinedMassMatrix } from "./solveXpbdCombinedMassMatrix";

/** Close an angular gap as one linearized block. */
export function applyXpbdRotationCorrection(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  theta: IAutoMovieVector3,
): void {
  const p: IAutoMovieVector3 | null = solveXpbdCombinedMassMatrix(
    angularMatrix(first),
    angularMatrix(second),
    theta,
  );
  if (p === null) return;
  turnXpbdBody(first, first.frozenInverseInertia(p), 1);
  if (second !== null) turnXpbdBody(second, second.frozenInverseInertia(p), -1);
}

function angularMatrix(body: AutoMovieEngineXpbdBody | null): number[] {
  if (body === null || !body.dynamic) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  return [...body.frozen];
}
