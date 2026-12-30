import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CUE_TABLE_MOUTH } from "./CUE_TABLE_MOUTH";

/**
 * The pool table read.
 */
const CUE_TABLE_WPA_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "WPA Recommended Equipment Specifications",
  address: "https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf",
  reads: "a 9 ft table's playing surface 100 (+1/8) x 50 (+1/8) in (5); the bed 29 1/4 to 31 in above the floor (2); the cushion's nose 62 1/2 to 64 1/2% of the ball's diameter above the bed (7); rails 4 to 7 1/2 in wide with the cushions (6); a pocket's mouth from cushion to cushion 4 1/2 to 4 5/8 in at a corner and 5 to 5 1/8 in at a side (9); balls 2 1/4 (+0.005) in across (16)",
};

/**
 * The ball's diameter, metres: WPA 16, 2 1/4 in.
 */
const CUE_TABLE_BALL: number = 2.25 * AutoMovieArchetypeUnits.INCH;

/** The band of each cue table dimension. */
export const CUE_TABLE_BANDS = {
  width: AutoMovieArchetypeBand.metres(
    50 * AutoMovieArchetypeUnits.INCH,
    50.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  length: AutoMovieArchetypeBand.metres(
    100 * AutoMovieArchetypeUnits.INCH,
    100.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  height: AutoMovieArchetypeBand.metres(
    29.25 * AutoMovieArchetypeUnits.INCH,
    31 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  nose: AutoMovieArchetypeBand.of("", 0.625, 0.645, CUE_TABLE_WPA_SOURCE),
  ballDiameter: {
    unit: "m",
    minimum: CUE_TABLE_BALL,
    maximum: sum<never>(CUE_TABLE_BALL, scaled<never>(0.005, AutoMovieArchetypeUnits.INCH)),
    source: CUE_TABLE_WPA_SOURCE,
  },
  mouth: AutoMovieArchetypeBand.metres(
    CUE_TABLE_MOUTH.corner,
    4.625 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  sideMouth: AutoMovieArchetypeBand.metres(
    CUE_TABLE_MOUTH.side,
    5.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  rail: AutoMovieArchetypeBand.metres(
    4 * AutoMovieArchetypeUnits.INCH,
    7.5 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
} as const satisfies Partial<Record<
  AutoMovieArchetypeCueTable.Dimension,
  IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
>>;
