import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLead";

/**
 * The widths a collar may have on one cohort's neck. An animal without a lead
 * has no such dimension.
 *
 * @param neck The neck's length from its root to the poll, metres.
 */
export function bandQuadrupedCollar(
  lead: Readonly<AutoMovieArchetypeQuadrupedLead.IParams> | undefined,
  neck: number,
): Pick<
  IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension>,
  "bands"
> {
  return lead === undefined
    ? {}
    : {
        bands: {
          collarWidth: {
            minimum: 0,
            maximum: neck,
            unit: "m",
            source: "the length of the neck that the collar lies on",
          },
        },
      };
}
