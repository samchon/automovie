import type {
  AutoMovieHumanSide,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

export interface ITrouserPanel extends IAutoMovieGarmentPanel {
  readonly side: AutoMovieHumanSide;
  readonly face: 1 | -1;
  /**
   * Rows from the waist to the hem, each running from the centre or inseam
   * to the outseam. A row above a dart apex has both legs, so its columns
   * `dart` and `dart + 1` are one material column.
   */
  readonly rows: readonly (readonly IAutoMovieVector2[])[];
  /** Index of the row through the full seat, where the crotch curve starts. */
  readonly seat: number;
  /** Index of the row through the fork. */
  readonly fork: number;
  /** Material column of the dart legs, or null without a dart. */
  readonly dart: number | null;
}
