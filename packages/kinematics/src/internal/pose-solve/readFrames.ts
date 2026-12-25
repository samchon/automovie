import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";

/** An entry of the ground that asks nothing and makes two frames read. */
export function readFrames(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame = WORLD_FRAME,
): Extract<StatementAsk, { readonly type: "hold" }> {
  return {
    type: "hold",
    a,
    b,
    surfaces: null,
    directions: [null, null, null, null, null, null],
    tolerance: { distance: 1, angle: 1 },
  };
}
