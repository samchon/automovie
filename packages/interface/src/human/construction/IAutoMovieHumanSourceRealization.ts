import type { IAutoMovieConstructionView } from "../../construction/chart/IAutoMovieConstructionView";
import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieViewLoft } from "../../construction/chart/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { IAutoMovieHumanMassSource } from "../anthropometry/IAutoMovieHumanMassSource";

/** The part and its loft. */
export interface IAutoMovieHumanSourceRealization {
  /**
   * Actual consumed mass parent/contact, when this result is a mass; no
   * reconstructed attachment is published.
   */
  massConnection?: IAutoMovieHumanMassSource.IConnection;
  /** The view part handed to the operator, or null when the knots are malformed. */
  part: IAutoMovieViewPart | null;

  /** The operator's result, or null with the part. */
  loft: IAutoMovieViewLoft.IResult | null;

  /**
   * The part as the construction tree's view record, metres, or null with the
   * part.
   */
  view: IAutoMovieConstructionView | null;

  /** Every broken premise. */
  diagnostics: IAutoMovieLoftContract.IDiagnostic[];
}
