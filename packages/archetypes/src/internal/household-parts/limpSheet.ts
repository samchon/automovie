import type { IAutoMovieModelYieldSheet } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";

/**
 * The limp cloth or paper of a piece whose warp runs along its own `+Z`.
 *
 * @param measured What was measured of it. Absent, the piece is stiff, and no cloth is made up.
 */
export function limpSheet(
  measured: Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> | undefined,
): Pick<IObjectPart.IPiece, "yields"> {
  return measured === undefined
    ? {}
    : {
        yields: {
          type: "sheet",
          fabric: measured.fabric,
          along: "z",
          source: measured.source,
        },
      };
}
