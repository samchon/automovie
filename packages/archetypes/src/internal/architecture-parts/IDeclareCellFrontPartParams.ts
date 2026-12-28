import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a barred prison cell front as a reusable part. */
export interface IDeclareCellFrontPartParams
  extends Partial<Record<AutoMovieArchetypeCellFront.Dimension, PartMeasure>> {
  /** Whether dimensions follow published prison codes or author specimen values. Default `"published"`. */
  readonly source?: AutoMovieArchetypeCellFront.Source;

  /** Color overrides for the bars. */
  readonly colors?: Readonly<Partial<Record<"bars", string>>>;
}
