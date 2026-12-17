import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArchetypeMassArithmeticNormalizationResult } from "../physical-properties/IArchetypeMassArithmeticNormalizationResult";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import type { ITableMassLayout } from "./ITableMassLayout";

/** Independently requested table facts, in the table's rest frame. */
export interface ITablePlanOutputs {
  readonly layout: ITableMassLayout;
  readonly normalization: IArchetypeMassArithmeticNormalizationResult;
  readonly centre: IAutoMovieVector3;
  readonly resolved: IResolvedArchetypeMasses;
}
