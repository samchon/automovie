import type { AutoMovieArchetypeCueTable } from "../../../templates/sport/AutoMovieArchetypeCueTable";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { CUE_TABLE_INCH } from "./CUE_TABLE_INCH";
import { CUE_TABLE_WPA_SOURCE } from "./CUE_TABLE_WPA_SOURCE";
import { CUE_TABLE_BALL } from "./CUE_TABLE_BALL";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

export const CUE_TABLE_BANDS: Readonly<Partial<Record<
  AutoMovieArchetypeCueTable.Dimension,
  IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
>>> = {
  width: AutoMovieArchetypeDraw.band("m", 50 * CUE_TABLE_INCH, 50.125 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
  length: AutoMovieArchetypeDraw.band("m", 100 * CUE_TABLE_INCH, 100.125 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
  height: AutoMovieArchetypeDraw.band("m", 29.25 * CUE_TABLE_INCH, 31 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
  nose: AutoMovieArchetypeDraw.band("", 0.625, 0.645, CUE_TABLE_WPA_SOURCE),
  ballDiameter: AutoMovieArchetypeDraw.band(
    "m",
    CUE_TABLE_BALL: CUE_TABLE_BALL,
    AutoMovieArchetypeMeasure.sum([CUE_TABLE_BALL, AutoMovieArchetypeMeasure.product([0.005, CUE_TABLE_INCH])]),
    CUE_TABLE_WPA_SOURCE: CUE_TABLE_WPA_SOURCE,
  ),
  mouth: AutoMovieArchetypeDraw.band("m", 4.5 * CUE_TABLE_INCH, 4.625 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
  sideMouth: AutoMovieArchetypeDraw.band("m", 5 * CUE_TABLE_INCH, 5.125 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
  rail: AutoMovieArchetypeDraw.band("m", 4 * CUE_TABLE_INCH, 7.5 * CUE_TABLE_INCH, CUE_TABLE_WPA_SOURCE),
};
