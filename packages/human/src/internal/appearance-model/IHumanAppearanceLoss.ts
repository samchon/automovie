import type {
  AutoMovieExportFeature,
  IAutoMovieExportOptions,
} from "@automovie/interface";

/** One authored quality the portable model cannot carry, before any export. */
export interface IHumanAppearanceLoss {
  /** Model part that shows the loss. */
  readonly part: string;

  /** Feature that changes. */
  readonly feature: AutoMovieExportFeature;

  /** What becomes of the feature. */
  readonly loss: IAutoMovieExportOptions.IGrant["loss"];

  /** Whether a still rest delivery shows it, or only a moving figure. */
  readonly profile: "rest" | "motion";

  /** What differs from the authored appearance. */
  readonly reason: string;
}
