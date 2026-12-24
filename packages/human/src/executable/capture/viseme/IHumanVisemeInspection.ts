import type {
  AutoMovieViseme,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/** Measurements on a separate instance of the subject's prepared skin. */
export interface IHumanVisemeInspection {
  /**
   * Measure one sound.
   *
   * @param beside Weights of channels in place of those of the sound.
   */
  measure(
    viseme: AutoMovieViseme,
    beside?: Readonly<Record<string, number>>,
  ): IAutoMovieInspectionDiagnostics.IFinding[];
  dispose(): void;
}
