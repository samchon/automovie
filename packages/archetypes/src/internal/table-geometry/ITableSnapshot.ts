import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "../physical-properties/IArchetypeMassArithmeticNormalizationResult";
import type { ITableDraw } from "./ITableDraw";
import type { ITableTopFace } from "./ITableTopFace";
import type { ITableMassLayout } from "./ITableMassLayout";

/** Private facts bound to one admitted table, copied on each successful extension. */
export interface ITableSnapshot {
  /** Published dimensions and catalogue selection. */
  table: ITableDraw;
  /** Upper face shared by contact, mass and full-model requests. */
  top?: ITableTopFace;
  /** Local mass inputs independent of ID and total kilograms. */
  layout?: ITableMassLayout;
  /** Stable common ratio denominator. */
  normalization?: IArchetypeMassArithmeticNormalizationResult;
  /** Weighted centre in metres, independent of positive total mass. */
  centre?: IAutoMovieVector3;
  /** Full model-space tensor, dependent on total mass. */
  properties?: AutoMovieArchetypeMass.IProperties;
}
