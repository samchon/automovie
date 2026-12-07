import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootArc,
} from "@automovie/interface";

import { humanFootArcQuintic } from "./humanFootArcQuintic";

/**
 * A section's pieces from its junctions' jets.
 *
 * @param pieces The pieces in ring order.
 * @param jets Each junction's jet.
 * @param count Points of each piece less one.
 * @returns Each piece's points, in the pieces' order.
 */
export function humanFootArcPieces<Junction extends string>(
  pieces: readonly IAutoMovieHumanFootArc.IPiece<Junction>[],
  jets: Readonly<Record<Junction, IAutoMovieHumanFootArc.IJet>>,
  count: number,
): AutoMovieVector2Tuple[][] {
  return pieces.map(
    (p: IAutoMovieHumanFootArc.IPiece<Junction>): AutoMovieVector2Tuple[] =>
      humanFootArcQuintic(jets[p.from], jets[p.to], count),
  );
}
