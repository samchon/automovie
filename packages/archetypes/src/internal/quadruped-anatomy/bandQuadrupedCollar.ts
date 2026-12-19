import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { IAutoMovieArchetypeBand } from "../../models/core/IAutoMovieArchetypeBand";

/**
 * The bands one cohort draws from: its tempo's, and the widths a collar may have
 * on its neck. An animal without a lead has no such dimension.
 *
 * @param tempo The stride-time coordinate's band.
 * @param neck The neck's length from its root to the poll, metres.
 */
export function bandQuadrupedCollar(
  tempo: Readonly<IAutoMovieArchetypeBand>,
  lead: Readonly<AutoMovieArchetypeQuadrupedLead.IParams> | undefined,
  neck: number,
): Pick<
  IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension>,
  "bands"
> {
  return {
    bands: {
      tempo,
      ...(lead === undefined
        ? {}
        : {
            collarWidth: {
              minimum: 0,
              maximum: neck,
              unit: "m",
              source: "the length of the neck that the collar lies on",
            },
          }),
    },
  };
}
