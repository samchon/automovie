import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** One synchronous preparation from borrowed, immutable author inputs. */
export interface IHumanBodyDefinition {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: IAutoMovieHumanBodyMeasures;
  /** Copy one foot in world millimetres: that side's own measures, else the likely ones. */
  readonly foot: (
    side: "left" | "right",
  ) => IAutoMovieHumanFootFrame.IDimensions;
  /** Copy one hand in world millimetres: that side's own measures, else the likely ones. */
  readonly hand: (side: "left" | "right") => IAutoMovieHumanHandMeasures;
}
