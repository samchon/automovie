import type { AutoMovieVector2Tuple, IAutoMovieHumanFootArc } from "@automovie/interface";

import { quintic } from "./quintic";

export function pieces<Junction extends string>(
  pieces: readonly IAutoMovieHumanFootArc.IPiece<Junction>[],
  jets: Readonly<Record<Junction, IAutoMovieHumanFootArc.IJet>>,
  count: number,
): AutoMovieVector2Tuple[][] {
  return pieces.map(
    (p: IAutoMovieHumanFootArc.IPiece<Junction>): AutoMovieVector2Tuple[] =>
      quintic(jets[p.from], jets[p.to], count),
  );
}
